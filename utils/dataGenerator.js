/**
 * Data Generation System for Autofillit
 * Generates realistic test data for various field types
 * Uses faker.js-like patterns with localization support
 */

class DataGenerator {
  constructor(locale = 'en', seed = null) {
    this.locale = locale;
    this.seed = seed;
    this.random = seed ? this.createSeededRandom(seed) : Math.random;
    
    // Initialize data sets for different locales
    this.initializeDataSets();
  }

  /**
   * Initialize locale-specific data sets
   */
  initializeDataSets() {
    this.data = {
      en: {
        firstNames: {
          male: ['James', 'John', 'Robert', 'Michael', 'William', 'David', 'Richard', 'Joseph', 'Thomas', 'Christopher', 'Charles', 'Daniel', 'Matthew', 'Anthony', 'Mark', 'Donald', 'Steven', 'Paul', 'Andrew', 'Joshua'],
          female: ['Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth', 'Barbara', 'Susan', 'Jessica', 'Sarah', 'Karen', 'Nancy', 'Lisa', 'Betty', 'Helen', 'Sandra', 'Donna', 'Carol', 'Ruth', 'Sharon', 'Michelle']
        },
        lastNames: ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'],
        companies: ['TechCorp', 'InnovateLabs', 'DataSystems', 'CloudWorks', 'NextGen Solutions', 'Digital Dynamics', 'FutureTech', 'SmartSystems', 'ProActive Inc', 'Quantum Labs'],
        jobTitles: ['Software Engineer', 'Product Manager', 'Data Analyst', 'UX Designer', 'Marketing Specialist', 'Sales Representative', 'Project Manager', 'Business Analyst', 'Quality Assurance Engineer', 'DevOps Engineer'],
        cities: ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'],
        states: ['California', 'Texas', 'Florida', 'New York', 'Pennsylvania', 'Illinois', 'Ohio', 'Georgia', 'North Carolina', 'Michigan'],
        streetNames: ['Main St', 'Oak Ave', 'Park Rd', 'Elm St', 'Washington Ave', 'Maple Dr', 'Cedar Ln', 'Pine St', 'First Ave', 'Second St'],
        domains: ['example.com', 'test.org', 'demo.net', 'sample.co', 'mock.io']
      },
      de: {
        firstNames: {
          male: ['Alexander', 'Maximilian', 'Paul', 'Leon', 'Luca', 'Ben', 'Jonas', 'Noah', 'Felix', 'Luis'],
          female: ['Emma', 'Hannah', 'Mia', 'Sofia', 'Lina', 'Emilia', 'Marie', 'Lena', 'Lea', 'Anna']
        },
        lastNames: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Weber', 'Meyer', 'Wagner', 'Becker', 'Schulz', 'Hoffmann'],
        companies: ['TechGmbH', 'InnovationAG', 'DatenSysteme', 'CloudWerke', 'ZukunftsTech', 'SmartLösungen', 'ProAktiv GmbH', 'QuantumLabs', 'DigitalDynamik', 'NextGenSolutions'],
        jobTitles: ['Softwareentwickler', 'Produktmanager', 'Datenanalyst', 'UX-Designer', 'Marketingspezialist', 'Vertriebsmitarbeiter', 'Projektmanager', 'Geschäftsanalyst', 'Qualitätsingenieur', 'DevOps-Ingenieur'],
        cities: ['Berlin', 'Hamburg', 'München', 'Köln', 'Frankfurt', 'Stuttgart', 'Düsseldorf', 'Dortmund', 'Essen', 'Leipzig'],
        states: ['Bayern', 'Baden-Württemberg', 'Nordrhein-Westfalen', 'Niedersachsen', 'Hessen', 'Sachsen', 'Rheinland-Pfalz', 'Berlin', 'Schleswig-Holstein', 'Brandenburg'],
        streetNames: ['Hauptstraße', 'Bahnhofstraße', 'Kirchstraße', 'Gartenstraße', 'Schulstraße', 'Dorfstraße', 'Lindenstraße', 'Bergstraße', 'Mühlenstraße', 'Feldstraße'],
        domains: ['beispiel.de', 'test.de', 'demo.de', 'muster.de', 'probe.de']
      },
      fr: {
        firstNames: {
          male: ['Gabriel', 'Raphaël', 'Léo', 'Louis', 'Lucas', 'Adam', 'Arthur', 'Hugo', 'Jules', 'Maël'],
          female: ['Emma', 'Jade', 'Louise', 'Alice', 'Chloé', 'Lina', 'Léa', 'Manon', 'Mathilde', 'Zoé']
        },
        lastNames: ['Martin', 'Bernard', 'Thomas', 'Petit', 'Robert', 'Richard', 'Durand', 'Dubois', 'Moreau', 'Laurent'],
        companies: ['TechSARL', 'InnovationSA', 'SystèmesDonnées', 'CloudTravaux', 'FuturTech', 'SolutionsSmart', 'ProActifSA', 'LabsQuantum', 'DynamiqueDigitale', 'NextGenSolutions'],
        jobTitles: ['Développeur logiciel', 'Chef de produit', 'Analyste de données', 'Designer UX', 'Spécialiste marketing', 'Représentant commercial', 'Chef de projet', 'Analyste métier', 'Ingénieur qualité', 'Ingénieur DevOps'],
        cities: ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg', 'Montpellier', 'Bordeaux', 'Lille'],
        states: ['Île-de-France', 'Auvergne-Rhône-Alpes', 'Nouvelle-Aquitaine', 'Occitanie', 'Hauts-de-France', 'Grand Est', 'Provence-Alpes-Côte d\'Azur', 'Pays de la Loire', 'Bretagne', 'Normandie'],
        streetNames: ['Rue de la Paix', 'Avenue des Champs', 'Boulevard Saint-Michel', 'Rue du Commerce', 'Place de la République', 'Rue de Rivoli', 'Avenue Montaigne', 'Rue Saint-Honoré', 'Boulevard Haussmann', 'Rue de la Liberté'],
        domains: ['exemple.fr', 'test.fr', 'demo.fr', 'echantillon.fr', 'essai.fr']
      }
    };

    // Lorem ipsum text for textareas
    this.loremWords = [
      'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
      'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
      'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
      'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
      'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
      'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
      'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
      'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'
    ];
  }

  /**
   * Create a seeded random number generator
   */
  createSeededRandom(seed) {
    let state = seed;
    return function() {
      state = (state * 9301 + 49297) % 233280;
      return state / 233280;
    };
  }

  /**
   * Get random item from array
   */
  randomChoice(array) {
    return array[Math.floor(this.random() * array.length)];
  }

  /**
   * Generate data for a specific field type
   */
  generateForField(fieldType, fieldInfo = {}) {
    const generators = {
      first_name: () => this.generateFirstName(),
      last_name: () => this.generateLastName(),
      full_name: () => this.generateFullName(),
      email: () => this.generateEmail(),
      username: () => this.generateUsername(),
      password: () => this.generatePassword(),
      phone: () => this.generatePhone(),
      company: () => this.generateCompany(),
      job_title: () => this.generateJobTitle(),
      address_line_1: () => this.generateAddressLine1(),
      address_line_2: () => this.generateAddressLine2(),
      city: () => this.generateCity(),
      state: () => this.generateState(),
      postal_code: () => this.generatePostalCode(),
      country: () => this.generateCountry(),
      website_url: () => this.generateWebsiteUrl(),
      date: () => this.generateDate(fieldInfo),
      number: () => this.generateNumber(fieldInfo),
      textarea_generic: () => this.generateTextarea(fieldInfo)
    };

    const generator = generators[fieldType];
    return generator ? generator() : this.generateGenericText();
  }

  /**
   * Individual field generators
   */
  generateFirstName() {
    const localeData = this.data[this.locale] || this.data.en;
    const gender = this.random() > 0.5 ? 'male' : 'female';
    return this.randomChoice(localeData.firstNames[gender]);
  }

  generateLastName() {
    const localeData = this.data[this.locale] || this.data.en;
    return this.randomChoice(localeData.lastNames);
  }

  generateFullName() {
    return `${this.generateFirstName()} ${this.generateLastName()}`;
  }

  generateEmail() {
    const firstName = this.generateFirstName().toLowerCase();
    const lastName = this.generateLastName().toLowerCase();
    const localeData = this.data[this.locale] || this.data.en;
    const domain = this.randomChoice(localeData.domains);
    
    const patterns = [
      `${firstName}.${lastName}@${domain}`,
      `${firstName}${lastName}@${domain}`,
      `${firstName}${Math.floor(this.random() * 999)}@${domain}`,
      `${firstName.charAt(0)}${lastName}@${domain}`
    ];
    
    return this.randomChoice(patterns);
  }

  generateUsername() {
    const firstName = this.generateFirstName().toLowerCase();
    const lastName = this.generateLastName().toLowerCase();
    
    const patterns = [
      `${firstName}${lastName}`,
      `${firstName}.${lastName}`,
      `${firstName}${Math.floor(this.random() * 9999)}`,
      `${firstName}_${lastName}`,
      `${firstName}${lastName.charAt(0)}`
    ];
    
    return this.randomChoice(patterns);
  }

  generatePassword() {
    // Generate a secure-looking but fake password
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(this.random() * chars.length));
    }
    return password;
  }

  generatePhone() {
    if (this.locale === 'de') {
      return `+49 ${Math.floor(this.random() * 900 + 100)} ${Math.floor(this.random() * 9000000 + 1000000)}`;
    } else if (this.locale === 'fr') {
      return `+33 ${Math.floor(this.random() * 9 + 1)} ${Math.floor(this.random() * 90 + 10)} ${Math.floor(this.random() * 90 + 10)} ${Math.floor(this.random() * 90 + 10)} ${Math.floor(this.random() * 90 + 10)}`;
    } else {
      // US format
      const area = Math.floor(this.random() * 900 + 100);
      const exchange = Math.floor(this.random() * 900 + 100);
      const number = Math.floor(this.random() * 9000 + 1000);
      return `(${area}) ${exchange}-${number}`;
    }
  }

  generateCompany() {
    const localeData = this.data[this.locale] || this.data.en;
    return this.randomChoice(localeData.companies);
  }

  generateJobTitle() {
    const localeData = this.data[this.locale] || this.data.en;
    return this.randomChoice(localeData.jobTitles);
  }

  generateAddressLine1() {
    const localeData = this.data[this.locale] || this.data.en;
    const number = Math.floor(this.random() * 9999 + 1);
    const street = this.randomChoice(localeData.streetNames);
    return `${number} ${street}`;
  }

  generateAddressLine2() {
    const types = ['Apt', 'Suite', 'Unit', 'Floor'];
    const type = this.randomChoice(types);
    const number = Math.floor(this.random() * 999 + 1);
    return Math.random() > 0.7 ? `${type} ${number}` : ''; // 30% chance of having address line 2
  }

  generateCity() {
    const localeData = this.data[this.locale] || this.data.en;
    return this.randomChoice(localeData.cities);
  }

  generateState() {
    const localeData = this.data[this.locale] || this.data.en;
    return this.randomChoice(localeData.states);
  }

  generatePostalCode() {
    if (this.locale === 'de') {
      return String(Math.floor(this.random() * 90000 + 10000));
    } else if (this.locale === 'fr') {
      return String(Math.floor(this.random() * 90000 + 10000));
    } else {
      // US ZIP code
      return String(Math.floor(this.random() * 90000 + 10000));
    }
  }

  generateCountry() {
    const countries = {
      en: ['United States', 'Canada', 'United Kingdom', 'Australia', 'New Zealand'],
      de: ['Deutschland', 'Österreich', 'Schweiz', 'Niederlande', 'Belgien'],
      fr: ['France', 'Belgique', 'Suisse', 'Canada', 'Luxembourg']
    };
    
    const localeCountries = countries[this.locale] || countries.en;
    return this.randomChoice(localeCountries);
  }

  generateWebsiteUrl() {
    const localeData = this.data[this.locale] || this.data.en;
    const domain = this.randomChoice(localeData.domains);
    const protocols = ['https://www.', 'https://'];
    const protocol = this.randomChoice(protocols);
    return `${protocol}${domain}`;
  }

  generateDate(fieldInfo = {}) {
    // Generate a date within the last 30 years for birthdays, or recent for other dates
    const now = new Date();
    const yearRange = fieldInfo.name && fieldInfo.name.includes('birth') ? 30 : 5;
    const randomDate = new Date(now.getFullYear() - Math.floor(this.random() * yearRange), 
                               Math.floor(this.random() * 12), 
                               Math.floor(this.random() * 28) + 1);
    
    return randomDate.toISOString().split('T')[0]; // YYYY-MM-DD format
  }

  generateNumber(fieldInfo = {}) {
    // Generate appropriate numbers based on context
    if (fieldInfo.name && fieldInfo.name.includes('age')) {
      return String(Math.floor(this.random() * 80 + 18));
    } else if (fieldInfo.name && fieldInfo.name.includes('quantity')) {
      return String(Math.floor(this.random() * 100 + 1));
    } else {
      return String(Math.floor(this.random() * 1000 + 1));
    }
  }

  generateTextarea(fieldInfo = {}) {
    const sentenceCount = Math.floor(this.random() * 4 + 2); // 2-5 sentences
    const sentences = [];
    
    for (let i = 0; i < sentenceCount; i++) {
      const wordCount = Math.floor(this.random() * 10 + 5); // 5-14 words per sentence
      const words = [];
      
      for (let j = 0; j < wordCount; j++) {
        words.push(this.randomChoice(this.loremWords));
      }
      
      sentences.push(words.join(' ') + '.');
    }
    
    return sentences.join(' ');
  }

  generateGenericText() {
    const wordCount = Math.floor(this.random() * 3 + 1); // 1-3 words
    const words = [];
    
    for (let i = 0; i < wordCount; i++) {
      words.push(this.randomChoice(this.loremWords));
    }
    
    return words.join(' ');
  }

  /**
   * Generate data for multiple fields at once
   */
  generateForFields(fields) {
    const results = {};
    
    fields.forEach(field => {
      results[field.id] = this.generateForField(field.detectedType, field);
    });
    
    return results;
  }

  /**
   * Set locale for data generation
   */
  setLocale(locale) {
    this.locale = locale;
  }

  /**
   * Set seed for reproducible data generation
   */
  setSeed(seed) {
    this.seed = seed;
    this.random = seed ? this.createSeededRandom(seed) : Math.random;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DataGenerator;
} else {
  window.DataGenerator = DataGenerator;
}
