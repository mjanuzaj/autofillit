/**
 * Background Service Worker for Autofillit Chrome Extension
 * Handles extension lifecycle, commands, and communication between components
 */

// Import utilities (Note: In MV3, we need to use importScripts for service workers)
try {
  importScripts('utils/profileManager.js');
} catch (error) {
  console.error('Failed to import ProfileManager:', error);
}

class AutofillitBackground {
  constructor() {
    try {
      this.profileManager = new ProfileManager();
      this.init();
    } catch (error) {
      console.error('Failed to initialize AutofillitBackground:', error);
    }
  }

  async init() {
    // Initialize profile manager
    await this.profileManager.initialize();
    
    // Set up event listeners
    this.setupEventListeners();
    
    console.log('Autofillit background service worker initialized');
  }

  setupEventListeners() {
    // Handle extension installation
    chrome.runtime.onInstalled.addListener((details) => {
      this.handleInstallation(details);
    });

    // Handle keyboard commands
    chrome.commands.onCommand.addListener((command) => {
      this.handleCommand(command);
    });

    // Handle messages from content scripts and popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });

    // Handle tab updates to inject content scripts if needed
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      this.handleTabUpdate(tabId, changeInfo, tab);
    });
  }

  async handleInstallation(details) {
    if (details.reason === 'install') {
      // First time installation
      console.log('Autofillit installed for the first time');
      
      // Create default profile
      await this.profileManager.initialize();
      
      // Open options page to welcome user
      chrome.tabs.create({
        url: chrome.runtime.getURL('options.html?welcome=true')
      });
    } else if (details.reason === 'update') {
      // Extension updated
      console.log('Autofillit updated to version', chrome.runtime.getManifest().version);
    }
  }

  async handleCommand(command) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab) {
        console.error('No active tab found');
        return;
      }

      // Check if domain is excluded
      const url = new URL(tab.url);
      const isExcluded = await this.profileManager.isDomainExcluded(url.hostname);
      
      if (isExcluded) {
        this.showNotification('Autofill disabled for this domain', 'warning');
        return;
      }

      switch (command) {
        case 'autofill-form':
          await this.executeAutofill(tab.id, 'form');
          break;
        case 'autofill-field':
          await this.executeAutofill(tab.id, 'field');
          break;
        default:
          console.warn('Unknown command:', command);
      }
    } catch (error) {
      console.error('Error handling command:', error);
      this.showNotification('Error executing autofill command', 'error');
    }
  }

  async handleMessage(message, sender, sendResponse) {
    try {
      switch (message.type) {
        case 'GET_AUTOFILL_CONFIG':
          const config = await this.profileManager.getAutofillConfig();
          sendResponse({ success: true, data: config });
          break;

        case 'GET_PROFILES':
          const profiles = await this.profileManager.getAllProfiles();
          sendResponse({ success: true, data: profiles });
          break;

        case 'GET_PROFILE':
          const profile = await this.profileManager.getProfile(message.profileId);
          sendResponse({ success: true, data: profile });
          break;

        case 'CREATE_PROFILE':
          const newProfile = await this.profileManager.createProfile(message.profileData);
          sendResponse({ success: true, data: newProfile });
          break;

        case 'UPDATE_PROFILE':
          const updatedProfile = await this.profileManager.updateProfile(message.profileId, message.updates);
          sendResponse({ success: true, data: updatedProfile });
          break;

        case 'DELETE_PROFILE':
          await this.profileManager.deleteProfile(message.profileId);
          sendResponse({ success: true });
          break;

        case 'SET_DEFAULT_PROFILE':
          await this.profileManager.setDefaultProfile(message.profileId);
          sendResponse({ success: true });
          break;

        case 'GET_SETTINGS':
          const settings = await this.profileManager.getSettings();
          sendResponse({ success: true, data: settings });
          break;

        case 'UPDATE_SETTINGS':
          const updatedSettings = await this.profileManager.saveSettings(message.settings);
          sendResponse({ success: true, data: updatedSettings });
          break;

        case 'UPDATE_SETTING':
          const newSettings = await this.profileManager.updateSetting(message.key, message.value);
          sendResponse({ success: true, data: newSettings });
          break;

        case 'EXECUTE_AUTOFILL':
          await this.executeAutofill(sender.tab.id, message.mode, message.options);
          sendResponse({ success: true });
          break;

        case 'CHECK_DOMAIN_EXCLUDED':
          const isExcluded = await this.profileManager.isDomainExcluded(message.domain);
          sendResponse({ success: true, data: isExcluded });
          break;

        case 'SHOW_NOTIFICATION':
          this.showNotification(message.message, message.type);
          sendResponse({ success: true });
          break;

        case 'IMPORT_PROFILE':
          const importedProfile = await this.profileManager.importProfile(message.profileData);
          sendResponse({ success: true, data: importedProfile });
          break;

        case 'EXPORT_PROFILE':
          const exportedData = await this.profileManager.exportProfile(message.profileId);
          sendResponse({ success: true, data: exportedData });
          break;

        case 'DUPLICATE_PROFILE':
          const duplicatedProfile = await this.profileManager.duplicateProfile(message.profileId);
          sendResponse({ success: true, data: duplicatedProfile });
          break;

        default:
          console.warn('Unknown message type:', message.type);
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  async handleTabUpdate(tabId, changeInfo, tab) {
    // Inject content script if needed when page loads
    if (changeInfo.status === 'complete' && tab.url && !tab.url.startsWith('chrome://')) {
      try {
        // Check if content script is already injected
        const results = await chrome.scripting.executeScript({
          target: { tabId: tabId },
          func: () => window.autofillitInjected === true
        });

        if (!results[0]?.result) {
          // Content script not injected, inject it
          await chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js']
          });

          await chrome.scripting.insertCSS({
            target: { tabId: tabId },
            files: ['content.css']
          });
        }
      } catch (error) {
        // Ignore errors for pages where we can't inject scripts
        console.debug('Could not inject content script:', error.message);
      }
    }
  }

  async executeAutofill(tabId, mode, options = {}) {
    try {
      // Get autofill configuration
      const config = await this.profileManager.getAutofillConfig();
      
      // Send autofill command to content script
      await chrome.tabs.sendMessage(tabId, {
        type: 'EXECUTE_AUTOFILL',
        mode: mode,
        config: config,
        options: options
      });

      // Show success notification
      const settings = await this.profileManager.getSettings();
      if (settings.showNotifications) {
        const message = mode === 'form' ? 'Form autofilled successfully' : 'Field autofilled successfully';
        this.showNotification(message, 'success');
      }
    } catch (error) {
      console.error('Error executing autofill:', error);
      this.showNotification('Failed to autofill', 'error');
    }
  }

  showNotification(message, type = 'info') {
    // Create notification
    const notificationId = 'autofillit_' + Date.now();
    
    chrome.notifications.create(notificationId, {
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Autofillit',
      message: message
    });

    // Auto-clear notification after 3 seconds
    setTimeout(() => {
      chrome.notifications.clear(notificationId);
    }, 3000);
  }

  async getActiveTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async isValidTab(tab) {
    if (!tab || !tab.url) return false;
    
    // Check if it's a valid web page
    const url = tab.url;
    return url.startsWith('http://') || url.startsWith('https://');
  }
}

// Initialize the background service worker
const autofillitBackground = new AutofillitBackground();
