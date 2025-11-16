/**
 * Content Script for Autofillit Chrome Extension
 * Handles form detection, field analysis, and autofill execution on web pages
 */

// Mark that content script is injected
window.autofillitInjected = true;

class AutofillitContent {
  constructor() {
    try {
      this.fieldDetector = new FieldDetector();
      this.dataGenerator = new DataGenerator();
      this.profileManager = new ProfileManager();
      this.detectedFields = [];
      this.isEnabled = true;
      this.currentConfig = null;
      this.uiElements = new Map();
      
      // Initialize directly since utilities are already loaded
      this.init();
    } catch (error) {
      console.error('Failed to initialize AutofillitContent:', error);
      // Try to initialize with a delay in case utilities are still loading
      setTimeout(() => {
        try {
          this.fieldDetector = new FieldDetector();
          this.dataGenerator = new DataGenerator();
          this.profileManager = new ProfileManager();
          this.detectedFields = [];
          this.isEnabled = true;
          this.currentConfig = null;
          this.uiElements = new Map();
          this.init();
        } catch (retryError) {
          console.error('Failed to initialize AutofillitContent on retry:', retryError);
        }
      }, 1000);
    }
  }

  async init() {
    try {
      // Check if required utilities are available
      if (!this.fieldDetector || !this.dataGenerator) {
        console.warn('Autofillit utilities not available, skipping initialization');
        return;
      }

      // Check if autofill is enabled for this domain
      const domain = window.location.hostname;
      const response = await chrome.runtime.sendMessage({
        type: 'CHECK_DOMAIN_EXCLUDED',
        domain: domain
      });
      
      if (response && response.success && response.data) {
        this.isEnabled = false;
        console.log('Autofillit disabled for domain:', domain);
        return;
      }

      // Get current configuration
      await this.updateConfig();
      
      // Set up event listeners
      this.setupEventListeners();
      
      // Initial field detection
      this.detectAndAnalyzeFields();
      
      console.log('Autofillit content script initialized');
    } catch (error) {
      console.error('Error initializing Autofillit content script:', error);
      // Try to continue with basic functionality
      this.setupEventListeners();
    }
  }

  async updateConfig() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_AUTOFILL_CONFIG' });
      if (response.success) {
        this.currentConfig = response.data;
        
        // Update data generator with new config
        if (this.dataGenerator) {
          this.dataGenerator.setLocale(this.currentConfig.locale);
          if (this.currentConfig.useSeededRandom && this.currentConfig.randomSeed) {
            this.dataGenerator.setSeed(this.currentConfig.randomSeed);
          }
        }
      }
    } catch (error) {
      console.error('Error updating config:', error);
    }
  }

  setupEventListeners() {
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true;
    });

    // Listen for DOM changes to detect new forms
    const observer = new MutationObserver((mutations) => {
      let shouldRedetect = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList') {
          mutation.addedNodes.forEach((node) => {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const hasFormElements = node.matches && (
                node.matches('form, input, textarea, select') ||
                node.querySelector('form, input, textarea, select')
              );
              if (hasFormElements) {
                shouldRedetect = true;
              }
            }
          });
        }
      });
      
      if (shouldRedetect) {
        // Debounce redetection
        clearTimeout(this.redetectTimeout);
        this.redetectTimeout = setTimeout(() => {
          this.detectAndAnalyzeFields();
        }, 500);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Listen for focus events to show field UI
    document.addEventListener('focusin', (event) => {
      this.handleFieldFocus(event);
    });

    document.addEventListener('focusout', (event) => {
      this.handleFieldBlur(event);
    });

    // Listen for form submissions to potentially save data
    document.addEventListener('submit', (event) => {
      this.handleFormSubmit(event);
    });
  }

  async handleMessage(message, sender, sendResponse) {
    try {
      switch (message.type) {
        case 'EXECUTE_AUTOFILL':
          await this.executeAutofill(message.mode, message.config, message.options);
          sendResponse({ success: true });
          break;

        case 'GET_DETECTED_FIELDS':
          sendResponse({ success: true, data: this.detectedFields });
          break;

        case 'DETECT_FIELDS':
          this.detectAndAnalyzeFields();
          sendResponse({ success: true, data: this.detectedFields });
          break;

        case 'CLEAR_FIELDS':
          await this.clearFields(message.options);
          sendResponse({ success: true });
          break;

        case 'UPDATE_CONFIG':
          await this.updateConfig();
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  detectAndAnalyzeFields() {
    if (!this.isEnabled || !this.fieldDetector) return;

    try {
      // Detect all fields on the page
      this.detectedFields = this.fieldDetector.detectFields();
      
      // Remove old UI elements
      this.clearFieldUI();
      
      console.log(`Detected ${this.detectedFields.length} fillable fields`);
      
      // Optionally show field indicators
      this.showFieldIndicators();
      
    } catch (error) {
      console.error('Error detecting fields:', error);
    }
  }

  async executeAutofill(mode, config, options = {}) {
    if (!this.isEnabled) return;

    try {
      // Update config if provided
      if (config) {
        this.currentConfig = config;
        if (this.dataGenerator) {
          this.dataGenerator.setLocale(config.locale);
          if (config.useSeededRandom && config.randomSeed) {
            this.dataGenerator.setSeed(config.randomSeed);
          }
        }
      }

      let fieldsToFill = [];

      if (mode === 'field') {
        // Fill only the focused field
        const activeElement = document.activeElement;
        const field = this.detectedFields.find(f => f.element === activeElement);
        if (field) {
          fieldsToFill = [field];
        }
      } else if (mode === 'form') {
        // Fill entire form or all fields
        if (options.formElement) {
          // Fill specific form
          fieldsToFill = this.detectedFields.filter(f => f.form === options.formElement);
        } else {
          // Find primary form or fill all fields
          const fieldGroups = this.fieldDetector.groupFieldsByForm(this.detectedFields);
          const primaryForm = this.fieldDetector.findPrimaryForm(fieldGroups);
          
          if (primaryForm) {
            fieldsToFill = primaryForm.fields;
          } else {
            fieldsToFill = this.detectedFields;
          }
        }
      }

      if (fieldsToFill.length === 0) {
        console.warn('No fields found to fill');
        return;
      }

      // Filter out excluded field types
      fieldsToFill = await this.filterExcludedFields(fieldsToFill);

      // Generate data for fields
      let fieldData = {};
      
      if (this.currentConfig.mode === 'profile' && this.currentConfig.profile) {
        // Use profile data
        fieldData = await this.generateProfileData(fieldsToFill, this.currentConfig.profile);
      } else {
        // Use random data
        fieldData = this.generateRandomData(fieldsToFill);
      }

      // Fill the fields
      await this.fillFields(fieldData);
      
      // Show success feedback
      this.showFillFeedback(fieldsToFill.length);

    } catch (error) {
      console.error('Error executing autofill:', error);
      this.showErrorFeedback(error.message);
    }
  }

  async filterExcludedFields(fields) {
    const filteredFields = [];
    
    for (const field of fields) {
      try {
        const response = await chrome.runtime.sendMessage({
          type: 'GET_SETTINGS'
        });
        
        if (response.success) {
          const settings = response.data;
          if (!settings.excludedFieldTypes.includes(field.detectedType)) {
            filteredFields.push(field);
          }
        } else {
          // If we can't get settings, include the field
          filteredFields.push(field);
        }
      } catch (error) {
        // If there's an error, include the field
        filteredFields.push(field);
      }
    }
    
    return filteredFields;
  }

  async generateProfileData(fields, profile) {
    const fieldData = {};
    
    fields.forEach(field => {
      const profileValue = profile.data[field.detectedType];
      if (profileValue && profileValue.trim() !== '') {
        fieldData[field.id] = profileValue;
      } else if (this.dataGenerator) {
        // Fall back to random data for missing profile fields
        fieldData[field.id] = this.dataGenerator.generateForField(field.detectedType, field);
      }
    });
    
    return fieldData;
  }

  generateRandomData(fields) {
    if (!this.dataGenerator) return {};
    
    return this.dataGenerator.generateForFields(fields);
  }

  async fillFields(fieldData) {
    for (const [fieldId, value] of Object.entries(fieldData)) {
      const field = this.detectedFields.find(f => f.id === fieldId);
      if (field && field.element) {
        await this.fillSingleField(field.element, value);
      }
    }
  }

  async fillSingleField(element, value) {
    try {
      // Focus the element
      element.focus();
      
      // Clear existing value
      element.value = '';
      
      // Trigger input event to clear any existing content
      element.dispatchEvent(new Event('input', { bubbles: true }));
      
      if (element.tagName.toLowerCase() === 'select') {
        // Handle select elements
        this.fillSelectElement(element, value);
      } else {
        // Handle input and textarea elements
        element.value = value;
        
        // Trigger events to notify the page of the change
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        element.dispatchEvent(new Event('blur', { bubbles: true }));
      }
      
      // Add visual feedback
      this.addFillAnimation(element);
      
    } catch (error) {
      console.error('Error filling field:', error);
    }
  }

  fillSelectElement(selectElement, value) {
    // Try to find matching option by value or text
    const options = Array.from(selectElement.options);
    
    // First try exact value match
    let matchingOption = options.find(option => 
      option.value.toLowerCase() === value.toLowerCase()
    );
    
    // If no exact match, try text content match
    if (!matchingOption) {
      matchingOption = options.find(option => 
        option.textContent.toLowerCase().includes(value.toLowerCase())
      );
    }
    
    // If still no match, try partial matches for common cases
    if (!matchingOption && value) {
      const valueLower = value.toLowerCase();
      matchingOption = options.find(option => {
        const optionText = option.textContent.toLowerCase();
        return optionText.includes(valueLower) || valueLower.includes(optionText);
      });
    }
    
    if (matchingOption) {
      selectElement.value = matchingOption.value;
      selectElement.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  addFillAnimation(element) {
    element.style.transition = 'background-color 0.3s ease';
    element.style.backgroundColor = '#e8f5e8';
    
    setTimeout(() => {
      element.style.backgroundColor = '';
      setTimeout(() => {
        element.style.transition = '';
      }, 300);
    }, 600);
  }

  async clearFields(options = {}) {
    let fieldsToClear = [];
    
    if (options.formElement) {
      fieldsToClear = this.detectedFields.filter(f => f.form === options.formElement);
    } else {
      fieldsToClear = this.detectedFields;
    }
    
    fieldsToClear.forEach(field => {
      if (field.element) {
        field.element.value = '';
        field.element.dispatchEvent(new Event('input', { bubbles: true }));
        field.element.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    
    this.showClearFeedback(fieldsToClear.length);
  }

  handleFieldFocus(event) {
    if (!this.isEnabled) return;
    
    const element = event.target;
    if (this.isFormField(element)) {
      this.showFieldUI(element);
    }
  }

  handleFieldBlur(event) {
    // Hide field UI after a delay to allow clicking on it
    setTimeout(() => {
      this.hideFieldUI(event.target);
    }, 200);
  }

  handleFormSubmit(event) {
    // Could be used to learn from user behavior or save successful fills
    console.log('Form submitted:', event.target);
  }

  isFormField(element) {
    const tagName = element.tagName.toLowerCase();
    const type = element.type ? element.type.toLowerCase() : '';
    
    return (tagName === 'input' && !['hidden', 'submit', 'button', 'reset'].includes(type)) ||
           tagName === 'textarea' ||
           tagName === 'select';
  }

  showFieldUI(element) {
    if (!this.currentConfig || this.uiElements.has(element)) return;
    
    // Get settings to check if on-page UI is enabled
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }).then(response => {
      if (!response.success || !response.data.onPageUIEnabled) return;
      
      const field = this.detectedFields.find(f => f.element === element);
      if (!field) return;
      
      // Create UI button
      const button = document.createElement('div');
      button.className = 'autofillit-field-button';
      button.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
          <line x1="16" y1="13" x2="8" y2="13"/>
          <line x1="16" y1="17" x2="8" y2="17"/>
          <polyline points="10,9 9,9 8,9"/>
        </svg>
      `;
      
      // Position button
      const rect = element.getBoundingClientRect();
      button.style.position = 'absolute';
      button.style.top = (rect.top + window.scrollY + rect.height / 2 - 12) + 'px';
      button.style.left = (rect.right + window.scrollX - 30) + 'px';
      button.style.zIndex = '10000';
      
      // Add click handler
      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.showFieldMenu(element, button);
      });
      
      document.body.appendChild(button);
      this.uiElements.set(element, button);
    });
  }

  hideFieldUI(element) {
    const button = this.uiElements.get(element);
    if (button && button.parentNode) {
      button.parentNode.removeChild(button);
      this.uiElements.delete(element);
    }
  }

  showFieldMenu(element, button) {
    // Create context menu
    const menu = document.createElement('div');
    menu.className = 'autofillit-field-menu';
    menu.innerHTML = `
      <div class="autofillit-menu-item" data-action="fill-field">Fill this field</div>
      <div class="autofillit-menu-item" data-action="fill-form">Fill entire form</div>
      <div class="autofillit-menu-separator"></div>
      <div class="autofillit-menu-item" data-action="clear-field">Clear this field</div>
    `;
    
    // Position menu
    const rect = button.getBoundingClientRect();
    menu.style.position = 'absolute';
    menu.style.top = (rect.bottom + window.scrollY + 5) + 'px';
    menu.style.left = (rect.left + window.scrollX) + 'px';
    menu.style.zIndex = '10001';
    
    // Add click handlers
    menu.addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      if (action) {
        this.handleFieldMenuAction(action, element);
        menu.remove();
      }
    });
    
    // Remove menu when clicking outside
    const removeMenu = (e) => {
      if (!menu.contains(e.target)) {
        menu.remove();
        document.removeEventListener('click', removeMenu);
      }
    };
    
    setTimeout(() => {
      document.addEventListener('click', removeMenu);
    }, 100);
    
    document.body.appendChild(menu);
  }

  async handleFieldMenuAction(action, element) {
    switch (action) {
      case 'fill-field':
        element.focus();
        await this.executeAutofill('field', this.currentConfig);
        break;
      case 'fill-form':
        await this.executeAutofill('form', this.currentConfig, { formElement: element.form });
        break;
      case 'clear-field':
        element.value = '';
        element.dispatchEvent(new Event('input', { bubbles: true }));
        element.dispatchEvent(new Event('change', { bubbles: true }));
        break;
    }
  }

  showFieldIndicators() {
    // Optionally show subtle indicators on detected fields
    this.detectedFields.forEach(field => {
      if (field.element && field.confidence > 0.7) {
        field.element.style.boxShadow = '0 0 0 1px rgba(34, 197, 94, 0.3)';
        field.element.title = `Autofillit detected: ${field.detectedType} (${Math.round(field.confidence * 100)}% confidence)`;
      }
    });
  }

  clearFieldUI() {
    // Remove all UI elements
    this.uiElements.forEach((button, element) => {
      if (button.parentNode) {
        button.parentNode.removeChild(button);
      }
    });
    this.uiElements.clear();
    
    // Remove field indicators
    this.detectedFields.forEach(field => {
      if (field.element) {
        field.element.style.boxShadow = '';
        field.element.title = '';
      }
    });
  }

  showFillFeedback(fieldCount) {
    this.showToast(`Filled ${fieldCount} field${fieldCount !== 1 ? 's' : ''}`, 'success');
  }

  showClearFeedback(fieldCount) {
    this.showToast(`Cleared ${fieldCount} field${fieldCount !== 1 ? 's' : ''}`, 'info');
  }

  showErrorFeedback(message) {
    this.showToast(`Error: ${message}`, 'error');
  }

  showToast(message, type = 'info') {
    // Create toast notification
    const toast = document.createElement('div');
    toast.className = `autofillit-toast autofillit-toast-${type}`;
    toast.textContent = message;
    
    // Style toast
    toast.style.position = 'fixed';
    toast.style.top = '20px';
    toast.style.right = '20px';
    toast.style.zIndex = '10002';
    toast.style.padding = '12px 16px';
    toast.style.borderRadius = '6px';
    toast.style.color = 'white';
    toast.style.fontSize = '14px';
    toast.style.fontFamily = 'system-ui, -apple-system, sans-serif';
    toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'transform 0.3s ease';
    
    // Set background color based on type
    const colors = {
      success: '#22c55e',
      error: '#ef4444',
      warning: '#f59e0b',
      info: '#3b82f6'
    };
    toast.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
      toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after delay
    setTimeout(() => {
      toast.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }
}

// Initialize content script when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new AutofillitContent();
  });
} else {
  new AutofillitContent();
}
