# QuickShot Chrome Extension Setup Guide

## 🚀 Quick Setup

### 1. Load Extension in Chrome
1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `/extension` folder
5. The QuickShot extension should appear in your toolbar

### 2. Start Backend Server
```bash
cd backend
npm install
npm run dev
```
Backend runs on `http://localhost:3000`

### 3. Start Frontend React App
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:8080`

## 🧪 Testing the Extension

### Method 1: Use Test Page
1. Open the test page: `file:///path/to/screenshot-annotator/test.html`
2. Click the QuickShot extension icon
3. Try both capture modes:
   - **Visible Area**: Captures entire visible page
   - **Select Area**: Click and drag to select a region

### Method 2: Test on Any Website
1. Navigate to any regular website (not chrome:// pages)
2. Click the QuickShot extension icon
3. Test both capture modes

## 🎨 Updated Features

### Modern UI Design
- **Theme**: Matches the QuickShot landing page aesthetic
- **Colors**: Indigo primary (#6366f1), emerald accents
- **Typography**: Inter font family
- **Enhanced**: Improved spacing, shadows, and animations

### Screenshot Capture
- **Visible Area**: Full page screenshot with annotation overlay
- **Area Selection**: Interactive selection with visual feedback
- **Error Handling**: Better error messages for restricted pages
- **Notifications**: Browser notifications for capture status

### Authentication Integration
- **Web App Integration**: Redirects to React app for auth
- **Token Management**: Secure token storage in extension
- **Status Display**: Visual auth status in popup

## 🔧 Troubleshooting

### Screenshot Capture Not Working
1. **Check Permissions**: Ensure extension has `activeTab` permission
2. **Page Restrictions**: Cannot capture on `chrome://` or extension pages
3. **Console Logs**: Check browser console for error messages
4. **Reload Extension**: Go to `chrome://extensions/` and reload

### Selection Mode Issues
1. **Instructions**: Look for on-screen instructions during selection
2. **Minimum Size**: Selection must be at least 10x10 pixels
3. **ESC Key**: Press ESC to cancel selection mode
4. **Page Reload**: Try refreshing the page and retry

### Authentication Problems
1. **Backend Running**: Ensure backend server is running on port 3000
2. **Frontend Running**: Ensure React app is running on port 8080
3. **CORS Issues**: Backend should allow localhost:8080 requests
4. **Token Storage**: Check if tokens are stored in extension storage

### Annotation Overlay Not Appearing
1. **Content Script**: Check if content script is injected properly
2. **Fallback Mode**: Extension has multiple fallback methods
3. **Download Link**: Should show download link as final fallback
4. **Browser Notifications**: Check for notification permission

## 🛠️ Development

### File Structure
```
extension/
├── manifest.json          # Extension configuration
├── popup/
│   ├── popup.html         # Extension popup UI
│   ├── popup.css          # Modern styling (updated)
│   └── popup.js           # Popup logic (improved)
├── background/
│   └── background.js      # Service worker (enhanced)
├── content/
│   ├── content.js         # Content script
│   └── annotation-overlay.css
└── assets/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

### Key Improvements Made

#### 1. UI/UX Enhancements
- Modern gradient header with dot pattern
- CSS variables for consistent theming  
- Inter font family matching landing page
- Improved button styles and hover effects
- Better spacing and typography

#### 2. Functionality Fixes
- Enhanced error handling for screenshot capture
- Better validation of capture coordinates
- Improved fallback mechanisms for annotation overlay
- Browser notifications for capture status
- Debug logging for troubleshooting

#### 3. Integration Improvements
- Correct port configuration (8080 for frontend)
- Better auth state management
- Improved message passing between scripts
- Enhanced permission handling

### Browser Permissions
```json
{
  "permissions": [
    "activeTab",      // Access to current tab
    "storage",        // Store settings/tokens
    "scripting",      // Inject content scripts
    "tabs",           // Query tab information
    "notifications"   // Show capture notifications
  ]
}
```

## 📱 Browser Compatibility

### Supported
- ✅ Chrome (Manifest V3)
- ✅ Edge (Chromium-based)
- ✅ Brave
- ✅ Opera

### Not Supported
- ❌ Firefox (different manifest format)
- ❌ Safari (different extension system)

## 🐛 Common Issues

### "Cannot capture screenshots on browser pages"
- **Cause**: Trying to capture chrome:// pages or extension pages
- **Solution**: Navigate to a regular website

### "Permission denied"
- **Cause**: Extension lacks necessary permissions
- **Solution**: Reload extension or check permissions

### Selection overlay not appearing
- **Cause**: Content script injection failed
- **Solution**: Refresh page and try again

### Authentication not working
- **Cause**: Backend/frontend not running
- **Solution**: Start both servers and check ports

## 🎯 Next Steps

1. **Test thoroughly** on different websites
2. **Check browser console** for any errors
3. **Verify backend/frontend** are running properly
4. **Test auth flow** through React app
5. **Validate screenshot upload** functionality

## 📞 Support

If you encounter issues:

1. Check browser console logs
2. Verify all servers are running
3. Test with the provided test.html page
4. Check extension permissions in chrome://extensions/

The extension now has a modern UI that matches your landing page theme and robust screenshot capture functionality with proper error handling and fallbacks.
