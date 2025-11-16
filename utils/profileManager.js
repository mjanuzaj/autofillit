/**
 * Profile Manager for Autofillit
 * Handles user-saved profiles for personal data autofill
 */

class ProfileManager {
  constructor() {
    this.storageKey = 'autofillit_profiles';
    this.settingsKey = 'autofillit_settings';
    this.defaultProfile = {
      id: 'default',
      name: 'Default Profile',
      isDefault: true,
      data: {
        first_name: '',
        last_name: '',
        full_name: '',
        email: '',
        username: '',
        phone: '',
        company: '',
        job_title: '',
        address_line_1: '',
        address_line_2: '',
        city: '',
        state: '',
        postal_code: '',
        country: '',
        website_url: '',
        date_of_birth: ''
      },
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };
  }

  /**
   * Initialize the profile manager
   */
  async initialize() {
    const profiles = await this.getAllProfiles();
    if (profiles.length === 0) {
      await this.createProfile(this.defaultProfile);
    }
  }

  /**
   * Get all profiles from storage
   */
  async getAllProfiles() {
    try {
      const result = await chrome.storage.local.get(this.storageKey);
      return result[this.storageKey] || [];
    } catch (error) {
      console.error('Error getting profiles:', error);
      return [];
    }
  }

  /**
   * Get a specific profile by ID
   */
  async getProfile(profileId) {
    const profiles = await this.getAllProfiles();
    return profiles.find(profile => profile.id === profileId);
  }

  /**
   * Get the default profile
   */
  async getDefaultProfile() {
    const profiles = await this.getAllProfiles();
    return profiles.find(profile => profile.isDefault) || profiles[0];
  }

  /**
   * Create a new profile
   */
  async createProfile(profileData) {
    const profiles = await this.getAllProfiles();
    
    const newProfile = {
      id: profileData.id || this.generateProfileId(),
      name: profileData.name || 'New Profile',
      isDefault: profileData.isDefault || false,
      data: { ...this.defaultProfile.data, ...profileData.data },
      created: new Date().toISOString(),
      updated: new Date().toISOString()
    };

    // If this is set as default, remove default from others
    if (newProfile.isDefault) {
      profiles.forEach(profile => {
        profile.isDefault = false;
      });
    }

    profiles.push(newProfile);
    await this.saveProfiles(profiles);
    return newProfile;
  }

  /**
   * Update an existing profile
   */
  async updateProfile(profileId, updates) {
    const profiles = await this.getAllProfiles();
    const profileIndex = profiles.findIndex(profile => profile.id === profileId);
    
    if (profileIndex === -1) {
      throw new Error('Profile not found');
    }

    // If setting as default, remove default from others
    if (updates.isDefault) {
      profiles.forEach(profile => {
        profile.isDefault = false;
      });
    }

    profiles[profileIndex] = {
      ...profiles[profileIndex],
      ...updates,
      data: { ...profiles[profileIndex].data, ...updates.data },
      updated: new Date().toISOString()
    };

    await this.saveProfiles(profiles);
    return profiles[profileIndex];
  }

  /**
   * Delete a profile
   */
  async deleteProfile(profileId) {
    const profiles = await this.getAllProfiles();
    const filteredProfiles = profiles.filter(profile => profile.id !== profileId);
    
    if (filteredProfiles.length === profiles.length) {
      throw new Error('Profile not found');
    }

    // If we deleted the default profile, make the first remaining profile default
    const deletedProfile = profiles.find(profile => profile.id === profileId);
    if (deletedProfile && deletedProfile.isDefault && filteredProfiles.length > 0) {
      filteredProfiles[0].isDefault = true;
    }

    await this.saveProfiles(filteredProfiles);
    return true;
  }

  /**
   * Set a profile as default
   */
  async setDefaultProfile(profileId) {
    const profiles = await this.getAllProfiles();
    
    profiles.forEach(profile => {
      profile.isDefault = profile.id === profileId;
    });

    await this.saveProfiles(profiles);
    return true;
  }

  /**
   * Generate data for fields using a specific profile
   */
  async generateFromProfile(profileId, fields) {
    const profile = await this.getProfile(profileId);
    if (!profile) {
      throw new Error('Profile not found');
    }

    const results = {};
    
    fields.forEach(field => {
      const profileValue = profile.data[field.detectedType];
      if (profileValue && profileValue.trim() !== '') {
        results[field.id] = profileValue;
      }
    });

    return results;
  }

  /**
   * Get profile data for a specific field type
   */
  async getProfileDataForField(profileId, fieldType) {
    const profile = await this.getProfile(profileId);
    if (!profile) {
      return null;
    }

    return profile.data[fieldType] || null;
  }

  /**
   * Import profile from JSON
   */
  async importProfile(profileJson) {
    try {
      const profileData = typeof profileJson === 'string' ? JSON.parse(profileJson) : profileJson;
      
      // Validate profile structure
      if (!profileData.name || !profileData.data) {
        throw new Error('Invalid profile format');
      }

      // Generate new ID to avoid conflicts
      profileData.id = this.generateProfileId();
      profileData.isDefault = false;

      return await this.createProfile(profileData);
    } catch (error) {
      throw new Error('Failed to import profile: ' + error.message);
    }
  }

  /**
   * Export profile to JSON
   */
  async exportProfile(profileId) {
    const profile = await this.getProfile(profileId);
    if (!profile) {
      throw new Error('Profile not found');
    }

    // Remove internal fields for export
    const exportData = {
      name: profile.name,
      data: profile.data,
      exported: new Date().toISOString()
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Duplicate a profile
   */
  async duplicateProfile(profileId) {
    const profile = await this.getProfile(profileId);
    if (!profile) {
      throw new Error('Profile not found');
    }

    const duplicateData = {
      name: `${profile.name} (Copy)`,
      data: { ...profile.data },
      isDefault: false
    };

    return await this.createProfile(duplicateData);
  }

  /**
   * Save profiles to storage
   */
  async saveProfiles(profiles) {
    try {
      await chrome.storage.local.set({ [this.storageKey]: profiles });
    } catch (error) {
      console.error('Error saving profiles:', error);
      throw error;
    }
  }

  /**
   * Generate a unique profile ID
   */
  generateProfileId() {
    return 'profile_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Get extension settings
   */
  async getSettings() {
    try {
      const result = await chrome.storage.local.get(this.settingsKey);
      return result[this.settingsKey] || this.getDefaultSettings();
    } catch (error) {
      console.error('Error getting settings:', error);
      return this.getDefaultSettings();
    }
  }

  /**
   * Save extension settings
   */
  async saveSettings(settings) {
    try {
      await chrome.storage.local.set({ [this.settingsKey]: settings });
    } catch (error) {
      console.error('Error saving settings:', error);
      throw error;
    }
  }

  /**
   * Get default settings
   */
  getDefaultSettings() {
    return {
      locale: 'en',
      useSeededRandom: false,
      randomSeed: null,
      autoFillMode: 'random', // 'random' or 'profile'
      defaultProfileId: null,
      excludedDomains: [],
      excludedFieldTypes: ['password'],
      requirePasswordConfirmation: true,
      showNotifications: true,
      keyboardShortcutsEnabled: true,
      onPageUIEnabled: true,
      theme: 'auto' // 'light', 'dark', 'auto'
    };
  }

  /**
   * Update specific setting
   */
  async updateSetting(key, value) {
    const settings = await this.getSettings();
    settings[key] = value;
    await this.saveSettings(settings);
    return settings;
  }

  /**
   * Check if domain is excluded
   */
  async isDomainExcluded(domain) {
    const settings = await this.getSettings();
    return settings.excludedDomains.some(excludedDomain => 
      domain.includes(excludedDomain) || excludedDomain.includes(domain)
    );
  }

  /**
   * Check if field type is excluded
   */
  async isFieldTypeExcluded(fieldType) {
    const settings = await this.getSettings();
    return settings.excludedFieldTypes.includes(fieldType);
  }

  /**
   * Get current autofill mode and profile
   */
  async getAutofillConfig() {
    const settings = await this.getSettings();
    
    if (settings.autoFillMode === 'profile') {
      const profileId = settings.defaultProfileId;
      const profile = profileId ? await this.getProfile(profileId) : await this.getDefaultProfile();
      
      return {
        mode: 'profile',
        profile: profile,
        locale: settings.locale,
        useSeededRandom: settings.useSeededRandom,
        randomSeed: settings.randomSeed
      };
    } else {
      return {
        mode: 'random',
        profile: null,
        locale: settings.locale,
        useSeededRandom: settings.useSeededRandom,
        randomSeed: settings.randomSeed
      };
    }
  }

  /**
   * Clear all data (for reset/uninstall)
   */
  async clearAllData() {
    try {
      await chrome.storage.local.remove([this.storageKey, this.settingsKey]);
    } catch (error) {
      console.error('Error clearing data:', error);
      throw error;
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProfileManager;
} else {
  window.ProfileManager = ProfileManager;
}
