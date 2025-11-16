/**
 * Options Page JavaScript for Autofillit Chrome Extension
 * Handles settings management, profile creation, and UI interactions
 */

class AutofillitOptions {
  constructor() {
    this.profiles = [];
    this.settings = {};
    this.currentEditingProfile = null;
    this.hasUnsavedChanges = false;
    
    this.init();
  }

  async init() {
    try {
      // Load data
      await this.loadData();
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Update UI
      this.updateUI();
      
      // Check for welcome parameter
      this.checkWelcomeMessage();
      
      console.log('Autofillit options page initialized');
    } catch (error) {
      console.error('Error initializing options page:', error);
      this.showNotification('Failed to initialize settings page', 'error');
    }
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
    } catch (error) {
      console.error('Error loading data:', error);
    }
  }

  setupEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const section = e.currentTarget.dataset.section;
        this.switchSection(section);
      });
    });

    // Profile management
    document.getElementById('createProfileBtn').addEventListener('click', () => {
      this.openProfileModal();
    });

    document.getElementById('profileForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveProfile();
    });

    document.getElementById('modalClose').addEventListener('click', () => {
      this.closeProfileModal();
    });

    document.getElementById('cancelProfileBtn').addEventListener('click', () => {
      this.closeProfileModal();
    });

    // Settings
    document.getElementById('localeSelect').addEventListener('change', (e) => {
      this.updateSetting('locale', e.target.value);
    });

    document.getElementById('useSeededRandom').addEventListener('change', (e) => {
      this.updateSetting('useSeededRandom', e.target.checked);
      this.toggleSeedGroup();
    });

    document.getElementById('randomSeed').addEventListener('input', (e) => {
      this.updateSetting('randomSeed', e.target.value);
    });

    document.getElementById('excludedDomains').addEventListener('input', (e) => {
      const domains = e.target.value.split('\n').map(d => d.trim()).filter(d => d);
      this.updateSetting('excludedDomains', domains);
    });

    document.querySelectorAll('.field-type-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', () => {
        this.updateExcludedFieldTypes();
      });
    });

    document.getElementById('showNotifications').addEventListener('change', (e) => {
      this.updateSetting('showNotifications', e.target.checked);
    });

    document.getElementById('onPageUIEnabled').addEventListener('change', (e) => {
      this.updateSetting('onPageUIEnabled', e.target.checked);
    });

    document.getElementById('themeSelect').addEventListener('change', (e) => {
      this.updateSetting('theme', e.target.value);
    });

    // Footer actions
    document.getElementById('exportSettingsBtn').addEventListener('click', () => {
      this.exportSettings();
    });

    document.getElementById('importSettingsBtn').addEventListener('click', () => {
      this.importSettings();
    });

    document.getElementById('resetSettingsBtn').addEventListener('click', () => {
      this.resetSettings();
    });

    document.getElementById('saveSettingsBtn').addEventListener('click', () => {
      this.saveAllSettings();
    });

    // Import file input
    document.getElementById('importFileInput').addEventListener('change', (e) => {
      this.handleImportFile(e.target.files[0]);
    });

    // Modal overlay click
    document.getElementById('profileModal').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) {
        this.closeProfileModal();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      this.handleKeyboardShortcut(e);
    });

    // Track changes
    document.addEventListener('input', () => {
      this.hasUnsavedChanges = true;
      this.updateSaveButton();
    });

    document.addEventListener('change', () => {
      this.hasUnsavedChanges = true;
      this.updateSaveButton();
    });
  }

  updateUI() {
    this.renderProfiles();
    this.updateSettingsUI();
    this.updateSaveButton();
  }

  switchSection(sectionName) {
    // Update navigation
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.remove('active');
    });
    document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

    // Update sections
    document.querySelectorAll('.options-section').forEach(section => {
      section.classList.remove('active');
    });
    document.getElementById(`${sectionName}-section`).classList.add('active');
  }

  renderProfiles() {
    const grid = document.getElementById('profilesGrid');
    grid.innerHTML = '';

    if (this.profiles.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>No profiles created yet. Create your first profile to get started.</p>
        </div>
      `;
      return;
    }

    this.profiles.forEach(profile => {
      const card = document.createElement('div');
      card.className = `profile-card ${profile.isDefault ? 'default' : ''}`;
      
      const profileInfo = this.getProfileDisplayInfo(profile);
      
      card.innerHTML = `
        <div class="profile-header">
          <div>
            <div class="profile-name">${this.escapeHtml(profile.name)}</div>
            ${profile.isDefault ? '<span class="profile-badge">Default</span>' : ''}
          </div>
        </div>
        <div class="profile-info">
          ${profileInfo}
        </div>
        <div class="profile-actions">
          <button class="btn btn-secondary" onclick="autofillitOptions.editProfile('${profile.id}')">
            Edit
          </button>
          <button class="btn btn-secondary" onclick="autofillitOptions.duplicateProfile('${profile.id}')">
            Duplicate
          </button>
          ${!profile.isDefault ? `<button class="btn btn-secondary" onclick="autofillitOptions.setDefaultProfile('${profile.id}')">Set Default</button>` : ''}
          <button class="btn btn-secondary" onclick="autofillitOptions.exportProfile('${profile.id}')">
            Export
          </button>
          ${this.profiles.length > 1 ? `<button class="btn btn-danger" onclick="autofillitOptions.deleteProfile('${profile.id}')">Delete</button>` : ''}
        </div>
      `;
      
      grid.appendChild(card);
    });
  }

  getProfileDisplayInfo(profile) {
    const info = [];
    
    if (profile.data.email) info.push(`📧 ${profile.data.email}`);
    if (profile.data.phone) info.push(`📞 ${profile.data.phone}`);
    if (profile.data.company) info.push(`🏢 ${profile.data.company}`);
    if (profile.data.city && profile.data.state) {
      info.push(`📍 ${profile.data.city}, ${profile.data.state}`);
    } else if (profile.data.city) {
      info.push(`📍 ${profile.data.city}`);
    }
    
    return info.length > 0 ? info.join('<br>') : 'No information provided';
  }

  updateSettingsUI() {
    // Data generation settings
    document.getElementById('localeSelect').value = this.settings.locale || 'en';
    document.getElementById('useSeededRandom').checked = this.settings.useSeededRandom || false;
    document.getElementById('randomSeed').value = this.settings.randomSeed || '';
    
    // Behavior settings
    document.getElementById('excludedDomains').value = (this.settings.excludedDomains || []).join('\n');
    document.getElementById('showNotifications').checked = this.settings.showNotifications !== false;
    document.getElementById('onPageUIEnabled').checked = this.settings.onPageUIEnabled !== false;
    document.getElementById('themeSelect').value = this.settings.theme || 'auto';
    
    // Field type exclusions
    const excludedTypes = this.settings.excludedFieldTypes || ['password'];
    document.querySelectorAll('.field-type-checkbox').forEach(checkbox => {
      checkbox.checked = excludedTypes.includes(checkbox.value);
    });
    
    this.toggleSeedGroup();
  }

  toggleSeedGroup() {
    const seedGroup = document.getElementById('seedGroup');
    const useSeeded = document.getElementById('useSeededRandom').checked;
    seedGroup.style.display = useSeeded ? 'block' : 'none';
  }

  openProfileModal(profile = null) {
    this.currentEditingProfile = profile;
    const modal = document.getElementById('profileModal');
    const title = document.getElementById('modalTitle');
    const form = document.getElementById('profileForm');
    
    title.textContent = profile ? 'Edit Profile' : 'Create New Profile';
    
    if (profile) {
      // Fill form with profile data
      document.getElementById('profileName').value = profile.name;
      document.getElementById('firstName').value = profile.data.first_name || '';
      document.getElementById('lastName').value = profile.data.last_name || '';
      document.getElementById('email').value = profile.data.email || '';
      document.getElementById('phone').value = profile.data.phone || '';
      document.getElementById('company').value = profile.data.company || '';
      document.getElementById('jobTitle').value = profile.data.job_title || '';
      document.getElementById('addressLine1').value = profile.data.address_line_1 || '';
      document.getElementById('addressLine2').value = profile.data.address_line_2 || '';
      document.getElementById('city').value = profile.data.city || '';
      document.getElementById('state').value = profile.data.state || '';
      document.getElementById('postalCode').value = profile.data.postal_code || '';
      document.getElementById('country').value = profile.data.country || '';
      document.getElementById('websiteUrl').value = profile.data.website_url || '';
      document.getElementById('setAsDefault').checked = profile.isDefault;
    } else {
      // Clear form
      form.reset();
    }
    
    modal.classList.remove('hidden');
    document.getElementById('profileName').focus();
  }

  closeProfileModal() {
    document.getElementById('profileModal').classList.add('hidden');
    this.currentEditingProfile = null;
  }

  async saveProfile() {
    try {
      const formData = new FormData(document.getElementById('profileForm'));
      
      const profileData = {
        name: formData.get('profileName') || 'Untitled Profile',
        isDefault: document.getElementById('setAsDefault').checked,
        data: {
          first_name: document.getElementById('firstName').value,
          last_name: document.getElementById('lastName').value,
          full_name: `${document.getElementById('firstName').value} ${document.getElementById('lastName').value}`.trim(),
          email: document.getElementById('email').value,
          phone: document.getElementById('phone').value,
          company: document.getElementById('company').value,
          job_title: document.getElementById('jobTitle').value,
          address_line_1: document.getElementById('addressLine1').value,
          address_line_2: document.getElementById('addressLine2').value,
          city: document.getElementById('city').value,
          state: document.getElementById('state').value,
          postal_code: document.getElementById('postalCode').value,
          country: document.getElementById('country').value,
          website_url: document.getElementById('websiteUrl').value
        }
      };

      let response;
      if (this.currentEditingProfile) {
        // Update existing profile
        response = await chrome.runtime.sendMessage({
          type: 'UPDATE_PROFILE',
          profileId: this.currentEditingProfile.id,
          updates: profileData
        });
      } else {
        // Create new profile
        response = await chrome.runtime.sendMessage({
          type: 'CREATE_PROFILE',
          profileData: profileData
        });
      }

      if (response.success) {
        await this.loadData();
        this.renderProfiles();
        this.closeProfileModal();
        this.showNotification(
          this.currentEditingProfile ? 'Profile updated successfully' : 'Profile created successfully',
          'success'
        );
      } else {
        this.showNotification(response.error || 'Failed to save profile', 'error');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      this.showNotification('Failed to save profile', 'error');
    }
  }

  async editProfile(profileId) {
    const profile = this.profiles.find(p => p.id === profileId);
    if (profile) {
      this.openProfileModal(profile);
    }
  }

  async duplicateProfile(profileId) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'DUPLICATE_PROFILE',
        profileId: profileId
      });

      if (response.success) {
        await this.loadData();
        this.renderProfiles();
        this.showNotification('Profile duplicated successfully', 'success');
      } else {
        this.showNotification(response.error || 'Failed to duplicate profile', 'error');
      }
    } catch (error) {
      console.error('Error duplicating profile:', error);
      this.showNotification('Failed to duplicate profile', 'error');
    }
  }

  async setDefaultProfile(profileId) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SET_DEFAULT_PROFILE',
        profileId: profileId
      });

      if (response.success) {
        await this.loadData();
        this.renderProfiles();
        this.showNotification('Default profile updated', 'success');
      } else {
        this.showNotification(response.error || 'Failed to set default profile', 'error');
      }
    } catch (error) {
      console.error('Error setting default profile:', error);
      this.showNotification('Failed to set default profile', 'error');
    }
  }

  async deleteProfile(profileId) {
    if (!confirm('Are you sure you want to delete this profile? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'DELETE_PROFILE',
        profileId: profileId
      });

      if (response.success) {
        await this.loadData();
        this.renderProfiles();
        this.showNotification('Profile deleted successfully', 'success');
      } else {
        this.showNotification(response.error || 'Failed to delete profile', 'error');
      }
    } catch (error) {
      console.error('Error deleting profile:', error);
      this.showNotification('Failed to delete profile', 'error');
    }
  }

  async exportProfile(profileId) {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'EXPORT_PROFILE',
        profileId: profileId
      });

      if (response.success) {
        const profile = this.profiles.find(p => p.id === profileId);
        const filename = `autofillit-profile-${profile.name.replace(/[^a-z0-9]/gi, '-').toLowerCase()}.json`;
        
        this.downloadFile(response.data, filename, 'application/json');
        this.showNotification('Profile exported successfully', 'success');
      } else {
        this.showNotification(response.error || 'Failed to export profile', 'error');
      }
    } catch (error) {
      console.error('Error exporting profile:', error);
      this.showNotification('Failed to export profile', 'error');
    }
  }

  updateSetting(key, value) {
    this.settings[key] = value;
    this.hasUnsavedChanges = true;
    this.updateSaveButton();
  }

  updateExcludedFieldTypes() {
    const excludedTypes = [];
    document.querySelectorAll('.field-type-checkbox:checked').forEach(checkbox => {
      excludedTypes.push(checkbox.value);
    });
    this.updateSetting('excludedFieldTypes', excludedTypes);
  }

  async saveAllSettings() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        settings: this.settings
      });

      if (response.success) {
        this.hasUnsavedChanges = false;
        this.updateSaveButton();
        this.showNotification('Settings saved successfully', 'success');
      } else {
        this.showNotification(response.error || 'Failed to save settings', 'error');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      this.showNotification('Failed to save settings', 'error');
    }
  }

  updateSaveButton() {
    const saveBtn = document.getElementById('saveSettingsBtn');
    if (this.hasUnsavedChanges) {
      saveBtn.textContent = 'Save Changes *';
      saveBtn.classList.add('btn-primary');
      saveBtn.classList.remove('btn-secondary');
    } else {
      saveBtn.textContent = 'Save Changes';
      saveBtn.classList.remove('btn-primary');
      saveBtn.classList.add('btn-secondary');
    }
  }

  async exportSettings() {
    try {
      const exportData = {
        profiles: this.profiles,
        settings: this.settings,
        exported: new Date().toISOString(),
        version: '1.0.0'
      };

      const filename = `autofillit-settings-${new Date().toISOString().split('T')[0]}.json`;
      this.downloadFile(JSON.stringify(exportData, null, 2), filename, 'application/json');
      this.showNotification('Settings exported successfully', 'success');
    } catch (error) {
      console.error('Error exporting settings:', error);
      this.showNotification('Failed to export settings', 'error');
    }
  }

  importSettings() {
    document.getElementById('importFileInput').click();
  }

  async handleImportFile(file) {
    if (!file) return;

    try {
      const text = await file.text();
      const importData = JSON.parse(text);

      if (!importData.profiles && !importData.settings) {
        throw new Error('Invalid settings file format');
      }

      if (confirm('This will replace all current settings and profiles. Are you sure you want to continue?')) {
        // Import profiles
        if (importData.profiles) {
          for (const profile of importData.profiles) {
            await chrome.runtime.sendMessage({
              type: 'IMPORT_PROFILE',
              profileData: profile
            });
          }
        }

        // Import settings
        if (importData.settings) {
          await chrome.runtime.sendMessage({
            type: 'UPDATE_SETTINGS',
            settings: importData.settings
          });
        }

        await this.loadData();
        this.updateUI();
        this.showNotification('Settings imported successfully', 'success');
      }
    } catch (error) {
      console.error('Error importing settings:', error);
      this.showNotification('Failed to import settings: ' + error.message, 'error');
    }
  }

  async resetSettings() {
    if (!confirm('This will reset all settings to their default values. Are you sure?')) {
      return;
    }

    try {
      // Get default settings
      const defaultSettings = {
        locale: 'en',
        useSeededRandom: false,
        randomSeed: null,
        autoFillMode: 'random',
        defaultProfileId: null,
        excludedDomains: [],
        excludedFieldTypes: ['password'],
        requirePasswordConfirmation: true,
        showNotifications: true,
        keyboardShortcutsEnabled: true,
        onPageUIEnabled: true,
        theme: 'auto'
      };

      const response = await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        settings: defaultSettings
      });

      if (response.success) {
        this.settings = defaultSettings;
        this.updateSettingsUI();
        this.hasUnsavedChanges = false;
        this.updateSaveButton();
        this.showNotification('Settings reset to defaults', 'success');
      } else {
        this.showNotification('Failed to reset settings', 'error');
      }
    } catch (error) {
      console.error('Error resetting settings:', error);
      this.showNotification('Failed to reset settings', 'error');
    }
  }

  downloadFile(content, filename, contentType) {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  handleKeyboardShortcut(e) {
    if (e.key === 'Escape') {
      if (!document.getElementById('profileModal').classList.contains('hidden')) {
        this.closeProfileModal();
      }
    }

    if (e.ctrlKey && e.key === 's') {
      e.preventDefault();
      this.saveAllSettings();
    }
  }

  checkWelcomeMessage() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('welcome') === 'true') {
      setTimeout(() => {
        this.showNotification('Welcome to Autofillit! Configure your settings and create profiles to get started.', 'info');
      }, 1000);
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 16px 20px;
      border-radius: 8px;
      color: white;
      font-size: 14px;
      font-weight: 500;
      z-index: 1001;
      max-width: 400px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
      transform: translateX(100%);
      transition: transform 0.3s ease;
    `;
    
    const colors = {
      success: '#22c55e',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
      notification.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification);
        }
      }, 300);
    }, 5000);
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Initialize options page
let autofillitOptions;
document.addEventListener('DOMContentLoaded', () => {
  autofillitOptions = new AutofillitOptions();
});
