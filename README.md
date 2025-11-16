# Autofillit - Smart Form Autofill Chrome Extension

**Autofillit** is an intelligent Chrome extension designed for QA engineers, developers, and power users who frequently need to fill forms during testing. It automatically detects form fields and provides context-aware autofill suggestions with realistic test data.

## 🚀 Features

### Core Functionality
- **Intelligent Field Detection**: Automatically detects and categorizes form fields using advanced heuristics
- **Realistic Test Data Generation**: Generates faker.js-like data with localization support (English, German, French)
- **Multiple Autofill Modes**: 
  - Single field autofill
  - Whole form autofill
  - Profile-based autofill with saved personal data
- **Smart Field Mapping**: Maps fields to semantic types (name, email, phone, address, etc.)

### User Experience
- **Modern, Clean UI**: Professional interface with light/dark mode support
- **On-Page Integration**: Subtle autofill buttons that appear on form fields
- **Keyboard Shortcuts**: Quick access via customizable hotkeys
- **Real-time Notifications**: Non-intrusive feedback for user actions

### Customization & Safety
- **Profile Management**: Create and manage multiple user profiles
- **Domain Control**: Whitelist/blacklist domains for security
- **Field Type Exclusions**: Never autofill sensitive fields (passwords, credit cards)
- **Locale Support**: Generate data appropriate for different regions
- **Reproducible Testing**: Seeded randomization for consistent test data

## 📋 Requirements

- Chrome Browser (Manifest V3 compatible)
- No external dependencies required
- Works on all websites (respects security restrictions)

## 🛠️ Installation

### For Development

1. **Clone or Download** the extension files to a local directory
2. **Add Icons** (optional but recommended):
   - Create or download icons in PNG format
   - Place them in the `icons/` directory with names: `icon16.png`, `icon32.png`, `icon48.png`, `icon128.png`
   - See `icons/README.md` for guidelines

3. **Load Extension in Chrome**:
   - Open Chrome and navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked"
   - Select the `autofillit` directory
   - The extension should now appear in your extensions list

4. **Verify Installation**:
   - Look for the Autofillit icon in your Chrome toolbar
   - Click the icon to open the popup
   - Navigate to the options page to configure settings

### For Production

The extension can be packaged and distributed through the Chrome Web Store following Google's extension publishing guidelines.

## 🎯 Usage

### Quick Start

1. **Navigate to any webpage** with forms (e.g., signup pages, contact forms)
2. **Click the Autofillit icon** in your toolbar
3. **Choose your mode**:
   - "Random Test Data" for faker-like generated data
   - "Use Profile" to use your saved personal information
4. **Click "Autofill Current Page"** to fill all detected fields

### Keyboard Shortcuts

- `Ctrl+Shift+F` (or `Cmd+Shift+F` on Mac): Autofill current form
- `Ctrl+Shift+D` (or `Cmd+Shift+D` on Mac): Autofill focused field

*Note: Shortcuts can be customized in `chrome://extensions/shortcuts`*

### Advanced Features

#### Profile Management
1. Click the settings icon in the popup or go to the options page
2. Navigate to the "Profiles" section
3. Create profiles with your real information for quick form filling
4. Set a default profile or switch between multiple profiles

#### Domain Control
1. Go to options → "Behavior & Safety"
2. Add domains to exclude autofill (e.g., banking sites)
3. Configure which field types should never be autofilled

#### Data Generation Settings
1. Go to options → "Data Generation"
2. Choose your preferred locale (en, de, fr)
3. Enable seeded randomization for reproducible test data

## 🏗️ Architecture

### File Structure
```
autofillit/
├── manifest.json              # Extension manifest (MV3)
├── background.js             # Service worker for extension lifecycle
├── content.js               # Content script for page interaction
├── content.css             # Styles for on-page UI elements
├── popup.html              # Main popup interface
├── popup.css              # Popup styles
├── popup.js              # Popup functionality
├── options.html          # Settings/options page
├── options.css          # Options page styles
├── options.js          # Options page functionality
├── utils/
│   ├── fieldDetector.js    # Intelligent field detection
│   ├── dataGenerator.js    # Test data generation
│   └── profileManager.js   # Profile and settings management
├── icons/                  # Extension icons
└── README.md              # This file
```

### Core Components

#### Field Detection (`utils/fieldDetector.js`)
- Analyzes form elements using multiple strategies
- Considers attributes, labels, context, and patterns
- Assigns confidence scores to field type predictions
- Supports complex forms and dynamic content

#### Data Generation (`utils/dataGenerator.js`)
- Generates realistic test data for various field types
- Supports multiple locales with appropriate formatting
- Provides seeded randomization for reproducible tests
- Handles edge cases and special field requirements

#### Profile Management (`utils/profileManager.js`)
- Manages user profiles and extension settings
- Handles data persistence using Chrome storage APIs
- Provides import/export functionality
- Ensures data privacy and security

## 🔧 Customization

### Adding New Field Types

1. **Update Field Detector** (`utils/fieldDetector.js`):
   ```javascript
   this.patterns = {
     // Add new field type patterns
     new_field_type: [/pattern1/i, /pattern2/i]
   };
   ```

2. **Update Data Generator** (`utils/dataGenerator.js`):
   ```javascript
   generateForField(fieldType, fieldInfo) {
     const generators = {
       // Add new generator
       new_field_type: () => this.generateNewFieldType()
     };
   }
   ```

### Adding New Locales

1. **Extend Data Sets** in `dataGenerator.js`:
   ```javascript
   this.data = {
     // Add new locale
     'es': {
       firstNames: { male: [...], female: [...] },
       lastNames: [...],
       // ... other locale-specific data
     }
   };
   ```

2. **Update Locale Selector** in `options.html`:
   ```html
   <option value="es">Spanish (ES)</option>
   ```

## 🛡️ Security & Privacy

### Data Handling
- **No External Servers**: All data processing happens locally
- **Chrome Storage Only**: Uses browser's built-in storage APIs
- **No Data Collection**: Extension doesn't collect or transmit user data
- **Sensitive Field Protection**: Passwords and financial fields can be excluded

### Permissions
- `activeTab`: Access to current tab for form detection
- `storage`: Local data persistence for profiles and settings
- `scripting`: Inject content scripts for form interaction
- `host_permissions`: Access websites to detect and fill forms

### Best Practices
- Always review generated data before submitting forms
- Use domain exclusions for sensitive websites
- Regularly review and update your profiles
- Keep the extension updated for security patches

## 🐛 Troubleshooting

### Common Issues

**Extension not detecting fields:**
- Refresh the page and try again
- Check if the domain is excluded in settings
- Ensure the page has loaded completely

**Autofill not working:**
- Verify the extension has permissions for the current site
- Check browser console for error messages
- Try switching between random and profile modes

**Settings not saving:**
- Ensure you have sufficient storage space
- Check Chrome's extension permissions
- Try resetting to default settings

### Debug Mode
Enable Chrome Developer Tools and check the console for detailed error messages and debugging information.

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Make your changes
3. Test thoroughly on various websites
4. Submit a pull request with detailed description

### Code Style
- Use modern JavaScript (ES6+)
- Follow existing code formatting
- Add comments for complex logic
- Ensure accessibility compliance

### Testing
- Test on various form types (signup, checkout, surveys)
- Verify cross-browser compatibility
- Check accessibility with screen readers
- Test with different locales and data types

## 📝 License

This project is open source. Please review the license file for usage terms and conditions.

## 🆘 Support

For issues, feature requests, or questions:
1. Check the troubleshooting section above
2. Review existing issues in the project repository
3. Create a new issue with detailed information
4. Include browser version, extension version, and steps to reproduce

## 🔮 Future Enhancements

### Planned Features
- **AI-Powered Field Detection**: Machine learning for better field recognition
- **Custom Data Templates**: User-defined data generation templates
- **Form Learning**: Remember successful form fills for future use
- **Team Profiles**: Shared profiles for development teams
- **API Integration**: Connect with external data sources
- **Advanced Validation**: Respect form validation rules
- **Multi-Language UI**: Localized extension interface

### Performance Improvements
- **Lazy Loading**: Load utilities only when needed
- **Caching**: Cache field detection results
- **Optimization**: Reduce memory footprint and improve speed

---

**Made with ❤️ for QA engineers, developers, and power users who value efficiency and quality in their testing workflows.**
