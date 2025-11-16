/**
 * Popup JavaScript for Autofillit Chrome Extension
 * Handles popup UI interactions and communication with background script
 */

class AutofillitPopup {
  constructor() {
    this.currentTab = null;
    this.detectedFields = [];
    this.profiles = [];
    this.settings = {};
    this.isLoading = false;
    
    this.init();
  }

  async init() {
    try {
      // Get current tab
      await this.getCurrentTab();
      
      // Load initial data
      await this.loadData();
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Update UI
      this.updateUI();
      
      console.log('Autofillit popup initialized');
    } catch (error) {
      console.error('Error initializing popup:', error);
      this.showError('Failed to initialize extension');
    }
  }

  async getCurrentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    this.currentTab = tab;
  }

  async loadData() {
    try {
      // Load profiles
      const profilesResponse = await chrome.runtime.sendMessage({ type: 'GET_PROFILES' });
      if (profilesResponse.success) {
        this.profiles = profilesResponse.data;
      }

      // Load settings
      const settingsResponse = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
      if (settingsResponse.success) {
        this.settings = settingsResponse.data;
      }

      // Get detected fields from current tab
      if (this.currentTab && this.isValidTab()) {
        try {
          const fieldsResponse = await chrome.tabs.sendMessage(this.currentTab.id, {
            type: 'GET_DETECTED_FIELDS'
          });
          if (fieldsResponse && fieldsResponse.success) {
            this.detectedFields = fieldsResponse.data || [];
          }
        } catch (error) {
          // Content script might not be injected yet, try to detect fields
          try {
            const detectResponse = await chrome.tabs.sendMessage(this.currentTab.id, {
              type: 'DETECT_FIELDS'
            });
            if (detectResponse && detectResponse.success) {
              this.detectedFields = detectResponse.data || [];
            }
          } catch (detectError) {
            console.log('Could not detect fields on current page');
            this.detectedFields = [];
          }
        }
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  }

  setupEventListeners() {
    // Main action buttons
    document.getElementById('autofillFormBtn').addEventListener('click', () => {
      this.executeAutofill('form');
    });

    document.getElementById('autofillFieldBtn').addEventListener('click', () => {
      this.executeAutofill('field');
    });

    document.getElementById('clearFieldsBtn').addEventListener('click', () => {
      this.clearFields();
    });

    // Mode selection
    document.getElementById('modeSelect').addEventListener('change', (e) => {
      this.handleModeChange(e.target.value);
    });

    document.getElementById('profileSelect').addEventListener('change', (e) => {
      this.handleProfileChange(e.target.value);
    });

    // Settings toggles
    document.getElementById('showNotifications').addEventListener('change', (e) => {
      this.updateSetting('showNotifications', e.target.checked);
    });

    document.getElementById('onPageUI').addEventListener('change', (e) => {
      this.updateSetting('onPageUIEnabled', e.target.checked);
    });

    // Footer buttons
    document.getElementById('settingsBtn').addEventListener('click', () => {
      this.openOptionsPage();
    });

    document.getElementById('optionsBtn').addEventListener('click', () => {
      this.openOptionsPage();
    });

    document.getElementById('helpBtn').addEventListener('click', () => {
      this.openHelpPage();
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      this.handleKeyboardShortcut(e);
    });
  }

  updateUI() {
    // Update status
    this.updateStatus();
    
    // Update field count
    this.updateFieldCount();
    
    // Update mode selector
    this.updateModeSelector();
    
    // Update profile selector
    this.updateProfileSelector();
    
    // Update settings toggles
    this.updateSettingsToggles();
    
    // Update button states
    this.updateButtonStates();
  }

  updateStatus() {
    const statusIndicator = document.getElementById('statusIndicator');
    const statusText = document.getElementById('statusText');
    const statusDot = statusIndicator.querySelector('.status-dot');

    if (!this.isValidTab()) {
      statusText.textContent = 'Not available on this page';
      statusDot.className = 'status-dot error';
      return;
    }

    if (this.isLoading) {
      statusText.textContent = 'Processing...';
      statusDot.className = 'status-dot warning';
      return;
    }

    // Check if domain is excluded
    if (this.currentTab) {
      const domain = new URL(this.currentTab.url).hostname;
      chrome.runtime.sendMessage({
        type: 'CHECK_DOMAIN_EXCLUDED',
        domain: domain
      }).then(response => {
        if (response.success && response.data) {
          statusText.textContent = 'Disabled for this domain';
          statusDot.className = 'status-dot warning';
        } else {
          statusText.textContent = 'Ready';
          statusDot.className = 'status-dot';
        }
      });
    } else {
      statusText.textContent = 'Ready';
      statusDot.className = 'status-dot';
    }
  }

  updateFieldCount() {
    const fieldCountElement = document.getElementById('fieldCount');
    const count = this.detectedFields.length;
    
    if (count === 0) {
      fieldCountElement.textContent = 'No fillable fields detected';
    } else {
      fieldCountElement.textContent = `${count} field${count !== 1 ? 's' : ''} detected`;
    }
  }

  updateModeSelector() {
    const modeSelect = document.getElementById('modeSelect');
    modeSelect.value = this.settings.autoFillMode || 'random';
  }

  updateProfileSelector() {
    const profileSelect = document.getElementById('profileSelect');
    const modeSelect = document.getElementById('modeSelect');
    
    // Clear existing options
    profileSelect.innerHTML = '<option value="">Select Profile...</option>';
    
    // Add profiles
    this.profiles.forEach(profile => {
      const option = document.createElement('option');
      option.value = profile.id;
      option.textContent = profile.name;
      if (profile.id === this.settings.defaultProfileId) {
        option.selected = true;
      }
      profileSelect.appendChild(option);
    });

    // Show/hide profile selector based on mode
    if (modeSelect.value === 'profile') {
      profileSelect.classList.remove('hidden');
    } else {
      profileSelect.classList.add('hidden');
    }
  }

  updateSettingsToggles() {
    document.getElementById('showNotifications').checked = this.settings.showNotifications !== false;
    document.getElementById('onPageUI').checked = this.settings.onPageUIEnabled !== false;
  }

  updateButtonStates() {
    const hasFields = this.detectedFields.length > 0;
    const isValidPage = this.isValidTab();
    
    document.getElementById('autofillFormBtn').disabled = !hasFields || !isValidPage || this.isLoading;
    document.getElementById('autofillFieldBtn').disabled = !hasFields || !isValidPage || this.isLoading;
    document.getElementById('clearFieldsBtn').disabled = !hasFields || !isValidPage || this.isLoading;
  }

  async handleModeChange(mode) {
    try {
      await this.updateSetting('autoFillMode', mode);
      this.updateProfileSelector();
    } catch (error) {
      console.error('Error updating mode:', error);
    }
  }

  async handleProfileChange(profileId) {
    try {
      await this.updateSetting('defaultProfileId', profileId);
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  }

  async updateSetting(key, value) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTING',
        key: key,
        value: value
      });
      
      if (response.success) {
        this.settings = response.data;
      }
    } catch (error) {
      console.error('Error updating setting:', error);
    }
  }

  async executeAutofill(mode) {
    if (!this.isValidTab() || this.isLoading) return;

    try {
      this.setLoading(true);

      const response = await chrome.runtime.sendMessage({
        type: 'EXECUTE_AUTOFILL',
        mode: mode
      });

      if (response.success) {
        this.showSuccess(`${mode === 'form' ? 'Form' : 'Field'} filled successfully`);
        
        // Refresh field detection after a short delay
        setTimeout(() => {
          this.refreshFields();
        }, 1000);
      } else {
        this.showError(response.error || 'Failed to execute autofill');
      }
    } catch (error) {
      console.error('Error executing autofill:', error);
      this.showError('Failed to execute autofill');
    } finally {
      this.setLoading(false);
    }
  }

  async clearFields() {
    if (!this.isValidTab() || this.isLoading) return;

    try {
      this.setLoading(true);

      const response = await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'CLEAR_FIELDS'
      });

      if (response && response.success) {
        this.showSuccess('Fields cleared successfully');
      } else {
        this.showError('Failed to clear fields');
      }
    } catch (error) {
      console.error('Error clearing fields:', error);
      this.showError('Failed to clear fields');
    } finally {
      this.setLoading(false);
    }
  }

  async refreshFields() {
    if (!this.isValidTab()) return;

    try {
      const response = await chrome.tabs.sendMessage(this.currentTab.id, {
        type: 'DETECT_FIELDS'
      });

      if (response && response.success) {
        this.detectedFields = response.data || [];
        this.updateFieldCount();
        this.updateButtonStates();
      }
    } catch (error) {
      console.log('Could not refresh fields');
    }
  }

  handleKeyboardShortcut(e) {
    // Handle popup-specific shortcuts
    if (e.key === 'Escape') {
      window.close();
    }
  }

  openOptionsPage() {
    chrome.runtime.openOptionsPage();
    window.close();
  }

  openHelpPage() {
    chrome.tabs.create({
      url: 'https://github.com/autofillit/help'
    });
    window.close();
  }

  setLoading(loading) {
    this.isLoading = loading;
    const overlay = document.getElementById('loadingOverlay');
    
    if (loading) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
    
    this.updateButtonStates();
    this.updateStatus();
  }

  showSuccess(message) {
    this.showNotification(message, 'success');
  }

  showError(message) {
    this.showNotification(message, 'error');
  }

  showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Style notification
    notification.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      right: 10px;
      padding: 12px 16px;
      border-radius: 6px;
      color: white;
      font-size: 13px;
      font-weight: 500;
      z-index: 1001;
      transform: translateY(-100%);
      transition: transform 0.3s ease;
    `;
    
    // Set background color
    const colors = {
      success: '#22c55e',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
      notification.style.transform = 'translateY(0)';
    }, 100);
    
    // Remove after delay
    setTimeout(() => {
      notification.style.transform = 'translateY(-100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  isValidTab() {
    return this.currentTab && 
           this.currentTab.url && 
           (this.currentTab.url.startsWith('http://') || this.currentTab.url.startsWith('https://')) &&
           !this.currentTab.url.startsWith('chrome://') &&
           !this.currentTab.url.startsWith('chrome-extension://');
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new AutofillitPopup();
});
