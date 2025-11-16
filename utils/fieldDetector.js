/**
 * Field Detection Utilities for Autofillit
 * Intelligently detects and categorizes form fields based on various attributes
 */

class FieldDetector {
  constructor() {
    // Field type patterns for intelligent detection
    this.patterns = {
      first_name: [
        /first.*name/i, /given.*name/i, /fname/i, /firstname/i,
        /prenom/i, /vorname/i, /nome/i
      ],
      last_name: [
        /last.*name/i, /family.*name/i, /surname/i, /lname/i, /lastname/i,
        /nom.*famille/i, /nachname/i, /cognome/i, /apellido/i
      ],
      full_name: [
        /^name$/i, /full.*name/i, /complete.*name/i, /your.*name/i,
        /display.*name/i, /real.*name/i
      ],
      email: [
        /email/i, /e-mail/i, /mail/i, /correo/i, /courriel/i, /e_mail/i
      ],
      username: [
        /username/i, /user.*name/i, /login/i, /account/i, /handle/i,
        /nickname/i, /pseudo/i, /usuario/i
      ],
      password: [
        /password/i, /passwd/i, /pwd/i, /pass/i, /contraseña/i,
        /mot.*passe/i, /passwort/i, /senha/i
      ],
      phone: [
        /phone/i, /tel/i, /mobile/i, /cell/i, /telephone/i,
        /telefono/i, /telefon/i, /numero/i
      ],
      company: [
        /company/i, /organization/i, /employer/i, /business/i,
        /enterprise/i, /corp/i, /firm/i, /empresa/i, /societe/i
      ],
      job_title: [
        /title/i, /position/i, /job/i, /role/i, /occupation/i,
        /profession/i, /cargo/i, /poste/i, /beruf/i
      ],
      address_line_1: [
        /address.*1/i, /street.*1/i, /addr.*1/i, /line.*1/i,
        /address$/i, /street$/i, /direccion/i, /adresse/i, /strasse/i
      ],
      address_line_2: [
        /address.*2/i, /street.*2/i, /addr.*2/i, /line.*2/i,
        /apartment/i, /apt/i, /suite/i, /unit/i, /floor/i
      ],
      city: [
        /city/i, /town/i, /locality/i, /ciudad/i, /ville/i, /stadt/i, /citta/i
      ],
      state: [
        /state/i, /province/i, /region/i, /county/i, /estado/i,
        /provincia/i, /land/i, /regione/i
      ],
      postal_code: [
        /zip/i, /postal/i, /postcode/i, /zipcode/i, /zip.*code/i,
        /codigo.*postal/i, /code.*postal/i, /plz/i, /cap/i
      ],
      country: [
        /country/i, /nation/i, /pais/i, /pays/i, /land/i, /paese/i
      ],
      website_url: [
        /website/i, /url/i, /homepage/i, /site/i, /web/i, /link/i,
        /sitio/i, /page.*web/i
      ],
      date: [
        /date/i, /birth/i, /birthday/i, /born/i, /anniversary/i,
        /fecha/i, /datum/i, /data/i, /jour/i
      ],
      number: [
        /number/i, /num/i, /quantity/i, /amount/i, /count/i,
        /numero/i, /nombre/i, /zahl/i, /numero/i
      ]
    };

    // Autocomplete attribute mappings
    this.autocompleteMap = {
      'given-name': 'first_name',
      'family-name': 'last_name',
      'name': 'full_name',
      'email': 'email',
      'username': 'username',
      'current-password': 'password',
      'new-password': 'password',
      'tel': 'phone',
      'organization': 'company',
      'organization-title': 'job_title',
      'street-address': 'address_line_1',
      'address-line1': 'address_line_1',
      'address-line2': 'address_line_2',
      'address-level2': 'city',
      'address-level1': 'state',
      'postal-code': 'postal_code',
      'country': 'country',
      'country-name': 'country',
      'url': 'website_url',
      'bday': 'date'
    };

    // Input type mappings
    this.typeMap = {
      'email': 'email',
      'password': 'password',
      'tel': 'phone',
      'url': 'website_url',
      'date': 'date',
      'number': 'number'
    };
  }

  /**
   * Detect all form fields on the page and categorize them
   * @returns {Array} Array of field objects with metadata
   */
  detectFields() {
    const fields = [];
    const formElements = document.querySelectorAll(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), textarea, select'
    );

    formElements.forEach((element, index) => {
      const fieldInfo = this.analyzeField(element, index);
      if (fieldInfo) {
        fields.push(fieldInfo);
      }
    });

    return fields;
  }

  /**
   * Analyze a single field and determine its type
   * @param {HTMLElement} element - The form element to analyze
   * @param {number} index - Element index for unique identification
   * @returns {Object|null} Field information object
   */
  analyzeField(element, index) {
    if (!this.isVisible(element) || element.disabled || element.readOnly) {
      return null;
    }

    const fieldInfo = {
      element: element,
      id: element.id || `autofillit-field-${index}`,
      name: element.name || '',
      type: element.type || 'text',
      tagName: element.tagName.toLowerCase(),
      placeholder: element.placeholder || '',
      label: this.getFieldLabel(element),
      autocomplete: element.autocomplete || '',
      className: element.className || '',
      detectedType: 'unknown',
      confidence: 0,
      form: element.form
    };

    // Determine field type using multiple strategies
    const detectionResult = this.determineFieldType(fieldInfo);
    fieldInfo.detectedType = detectionResult.type;
    fieldInfo.confidence = detectionResult.confidence;

    return fieldInfo;
  }

  /**
   * Determine field type using various detection strategies
   * @param {Object} fieldInfo - Field information object
   * @returns {Object} Detection result with type and confidence
   */
  determineFieldType(fieldInfo) {
    const strategies = [
      () => this.detectByAutocomplete(fieldInfo),
      () => this.detectByInputType(fieldInfo),
      () => this.detectByName(fieldInfo),
      () => this.detectByLabel(fieldInfo),
      () => this.detectByPlaceholder(fieldInfo),
      () => this.detectByContext(fieldInfo)
    ];

    let bestMatch = { type: 'textarea_generic', confidence: 0 };

    for (const strategy of strategies) {
      const result = strategy();
      if (result && result.confidence > bestMatch.confidence) {
        bestMatch = result;
      }
    }

    // Special handling for textareas
    if (fieldInfo.tagName === 'textarea' && bestMatch.confidence < 0.7) {
      bestMatch = { type: 'textarea_generic', confidence: 0.8 };
    }

    return bestMatch;
  }

  /**
   * Detect field type by autocomplete attribute
   */
  detectByAutocomplete(fieldInfo) {
    if (!fieldInfo.autocomplete) return null;
    
    const autocompleteType = this.autocompleteMap[fieldInfo.autocomplete.toLowerCase()];
    if (autocompleteType) {
      return { type: autocompleteType, confidence: 0.95 };
    }
    return null;
  }

  /**
   * Detect field type by input type attribute
   */
  detectByInputType(fieldInfo) {
    const inputType = this.typeMap[fieldInfo.type];
    if (inputType) {
      return { type: inputType, confidence: 0.9 };
    }
    return null;
  }

  /**
   * Detect field type by name attribute
   */
  detectByName(fieldInfo) {
    return this.matchPatterns(fieldInfo.name, 0.85);
  }

  /**
   * Detect field type by label text
   */
  detectByLabel(fieldInfo) {
    return this.matchPatterns(fieldInfo.label, 0.8);
  }

  /**
   * Detect field type by placeholder text
   */
  detectByPlaceholder(fieldInfo) {
    return this.matchPatterns(fieldInfo.placeholder, 0.75);
  }

  /**
   * Detect field type by surrounding context
   */
  detectByContext(fieldInfo) {
    const element = fieldInfo.element;
    const contextText = this.getContextText(element);
    return this.matchPatterns(contextText, 0.6);
  }

  /**
   * Match text against field type patterns
   */
  matchPatterns(text, baseConfidence) {
    if (!text) return null;

    for (const [fieldType, patterns] of Object.entries(this.patterns)) {
      for (const pattern of patterns) {
        if (pattern.test(text)) {
          return { type: fieldType, confidence: baseConfidence };
        }
      }
    }
    return null;
  }

  /**
   * Get the label text associated with a field
   */
  getFieldLabel(element) {
    // Try explicit label association
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent.trim();
    }

    // Try parent label
    const parentLabel = element.closest('label');
    if (parentLabel) {
      return parentLabel.textContent.replace(element.value || '', '').trim();
    }

    // Try aria-label
    if (element.getAttribute('aria-label')) {
      return element.getAttribute('aria-label');
    }

    // Try aria-labelledby
    const labelledBy = element.getAttribute('aria-labelledby');
    if (labelledBy) {
      const labelElement = document.getElementById(labelledBy);
      if (labelElement) return labelElement.textContent.trim();
    }

    return '';
  }

  /**
   * Get contextual text around the field
   */
  getContextText(element) {
    const contexts = [];
    
    // Previous sibling text
    const prevSibling = element.previousElementSibling;
    if (prevSibling && prevSibling.textContent) {
      contexts.push(prevSibling.textContent.trim());
    }

    // Parent element text
    const parent = element.parentElement;
    if (parent) {
      const parentText = parent.textContent.replace(element.value || '', '').trim();
      if (parentText.length < 100) { // Avoid too much noise
        contexts.push(parentText);
      }
    }

    return contexts.join(' ');
  }

  /**
   * Check if element is visible and interactable
   */
  isVisible(element) {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetWidth > 0 && 
           element.offsetHeight > 0;
  }

  /**
   * Group fields by their forms
   */
  groupFieldsByForm(fields) {
    const groups = new Map();
    
    fields.forEach(field => {
      const formKey = field.form ? field.form : 'no-form';
      if (!groups.has(formKey)) {
        groups.set(formKey, []);
      }
      groups.get(formKey).push(field);
    });

    return groups;
  }

  /**
   * Find the most relevant form on the page
   */
  findPrimaryForm(fieldGroups) {
    let primaryForm = null;
    let maxScore = 0;

    for (const [form, fields] of fieldGroups) {
      const score = this.calculateFormRelevanceScore(fields);
      if (score > maxScore) {
        maxScore = score;
        primaryForm = { form, fields, score };
      }
    }

    return primaryForm;
  }

  /**
   * Calculate relevance score for a form based on its fields
   */
  calculateFormRelevanceScore(fields) {
    let score = fields.length; // Base score from field count
    
    // Bonus for high-confidence field detections
    fields.forEach(field => {
      score += field.confidence;
      
      // Extra bonus for common form fields
      if (['email', 'first_name', 'last_name', 'phone'].includes(field.detectedType)) {
        score += 2;
      }
    });

    return score;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = FieldDetector;
} else {
  window.FieldDetector = FieldDetector;
}
