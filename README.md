# AbuseIPDB Lookup - Chrome Extension

A comprehensive Chrome extension for checking and reporting IP addresses using the AbuseIPDB API.

## Features

### 🔍 IP Address Checking
- Check single IP addresses for abuse reports and confidence scores
- View detailed information including:
  - Abuse Confidence Score
  - Country Code
  - Usage Type (e.g., Data Center, ISP)
  - ISP and Domain information
  - Total Reports and Distinct Users
  - Last Reported Date
  - Whitelist Status

### 📊 CIDR Block Checking
- Check entire IP ranges using CIDR notation (e.g., `192.168.0.0/24`)
- View block-level statistics:
  - Network address and netmask
  - Address range (min/max)
  - Number of possible hosts
  - Number of reported IPs in the block
  - List of reported addresses with their scores

### 🚨 IP Reporting
- Report malicious IPs directly from the extension
- Support for AbuseIPDB category selection:
  - Fraud Orders (3)
  - DDoS Attack (4)
  - FTP Brute-Force (5)
  - Phishing (7)
  - Port Scan (14)
  - Hacking (15)
  - SQL Injection (16)
  - Brute-Force (18)
  - And many more...
- Add detailed comments to your reports

### ⚙️ Flexible Output Formats
- **Text Mode**: Human-readable formatted output (default)
- **JSON Mode**: Raw JSON response from the API for advanced users or automation

### 📜 Recent Lookups
- Automatically tracks your last 5 IP lookups
- Quick re-check by clicking on history items

### 🔐 API Key Management
- Secure API key storage using Chrome's local storage
- Easy onboarding flow for first-time users
- API quota monitoring showing remaining lookups

## Installation

1. Clone this repository or download the files
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked" and select the extension directory
5. The AbuseIPDB Lookup icon should appear in your extensions toolbar

## Setup

1. Click the extension icon to open the popup
2. Enter your AbuseIPDB API key (get one free at https://www.abuseipdb.com/api)
3. Click "Save API Key"
4. You're ready to start checking IPs!

## Usage Examples

### Checking a Single IP
1. Click the extension icon
2. Make sure the "Single IP" tab is selected
3. Enter an IP address (e.g., `8.8.8.8`)
4. Click "Check IP"
5. View the detailed results

### Checking a CIDR Block
1. Click the extension icon
2. Click the "CIDR Block" tab
3. Enter a CIDR notation (e.g., `192.168.0.0/24`)
4. Click "Check Block"
5. View aggregated block statistics and reported IPs within the range

### Reporting an IP
1. Check an IP address first
2. If the abuse confidence score is ≥50%, a "🚨 Report this IP" button will appear
3. Click the button
4. Enter category IDs (e.g., `14,15` for Port Scan and Hacking)
5. Enter a detailed comment describing the abuse
6. Submit the report

### Using the Context Menu
1. Select any IP address on a webpage
2. Right-click and choose "Check IP on AbuseIPDB"
3. The extension popup will open with the IP pre-filled and results displayed

### Switching Output Format
1. Click the settings gear icon (⚙️)
2. Choose your preferred format:
   - **Text (Human Readable)**: Formatted display with labels
   - **JSON**: Raw API response
3. The format preference is saved for future lookups

## Settings

- **Output Format**: Choose between text and JSON output
- **Reset API Key**: Clear your stored API key and re-enter it
- **Clear Lookup History**: Remove all saved recent lookups

## API Rate Limits

The extension displays your remaining API quota in real-time. Free AbuseIPDB accounts typically have:
- 1,000 requests per day
- Rate limit headers are shown as "Lookups left: X/Y"

## Privacy

- Your API key is stored locally in Chrome's secure storage
- No data is sent to any server except AbuseIPDB's official API
- Lookup history is stored locally on your device

## Troubleshooting

### "Invalid API key or network error"
- Verify your API key is correct
- Check your internet connection
- Ensure you have available API quota

### "Invalid CIDR format"
- Make sure to use proper CIDR notation (e.g., `192.168.0.0/24`)
- The format should be: `xxx.xxx.xxx.xxx/yy`

### Report submission fails
- Ensure you enter at least one category ID
- Check that your comment is not empty
- Verify you have API quota remaining

## Development

### File Structure
- `manifest.json` - Chrome extension configuration
- `popup.html` - Extension popup UI
- `popup.js` - Main application logic and API integration
- `background.js` - Background service worker for context menu
- `style.css` - Styling for the extension
- `icon128.png` - Extension icon

### Key Functions
- `checkIP(ip)` - Check a single IP address
- `checkBlock(network)` - Check a CIDR block
- `reportIP(ip)` - Report an IP with categories and comment
- `checkQuota(apiKey)` - Verify API key and check remaining quota

## AbuseIPDB API Endpoints Used

- `GET /api/v2/check` - Check single IP addresses
- `GET /api/v2/check-block` - Check CIDR blocks
- `POST /api/v2/report` - Report malicious IPs

## Contributing

Contributions are welcome! Please feel free to submit pull requests or open issues for bugs and feature requests.

## License

This project is open source. See LICENSE file for details.

## Credits

- Built using the [AbuseIPDB API](https://www.abuseipdb.com/)
- Chrome Extension Manifest V3

## Version History

### v2.2
- Added CIDR block checking functionality
- Enhanced reporting with category support
- Added JSON output format option
- Extended displayed fields (CountryCode, UsageType, NumDistinctUsers, IsWhitelisted)
- Improved error handling
- Updated UI with tabbed interface

### v2.1 and earlier
- Basic IP checking
- Simple reporting
- Context menu integration
- Lookup history
