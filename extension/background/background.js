// Background service worker for screenshot capture
class ScreenshotCapture {
  constructor() {
    this.settings = null;
    this.setupMessageListeners();
    this.setupContextMenus();
    this.loadSettings();
    
    console.log('QuickShot extension initialized');
  }
  
  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['settings']);
      this.settings = result.settings || {
        autoUpload: true,
        copyToClipboard: true,
        defaultFolder: 'default'
      };
      console.log('Settings loaded:', this.settings);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  setupMessageListeners() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      this.handleMessage(request, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  setupContextMenus() {
    chrome.runtime.onInstalled.addListener(() => {
      chrome.contextMenus.create({
        id: "capture-visible-tab",
        title: "Capture visible area",
        contexts: ["page"]
      });

      chrome.contextMenus.create({
        id: "capture-selection",
        title: "Capture selection",
        contexts: ["page"]
      });
    });

    chrome.contextMenus.onClicked.addListener((info, tab) => {
      this.handleContextMenuClick(info, tab);
    });
  }

  async handleMessage(request, sender, sendResponse) {
    try {
      switch (request.action) {
        case 'captureVisibleTab':
          await this.captureVisibleTab(request, sendResponse);
          break;
        case 'captureSelection':
          await this.captureSelection(request, sendResponse);
          break;
        case 'uploadScreenshot':
          await this.uploadScreenshot(request, sendResponse);
          break;
        case 'getAuthToken':
          await this.getAuthToken(sendResponse);
          break;
        case 'setAuthToken':
          await this.setAuthToken(request.token, sendResponse);
          break;
        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('Background script error:', error);
      sendResponse({ error: error.message });
    }
  }

  async handleContextMenuClick(info, tab) {
    try {
      if (info.menuItemId === 'capture-visible-tab') {
        await this.captureVisibleTab({}, () => {});
      } else if (info.menuItemId === 'capture-selection') {
        // Inject content script to enable selection mode
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: this.enableSelectionMode
        });
      }
    } catch (error) {
      console.error('Context menu error:', error);
    }
  }

  async captureVisibleTab(request, sendResponse) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Check if we can capture this tab
      if (!tab || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('moz-extension://')) {
        sendResponse({ error: 'Cannot capture screenshots on browser pages. Please try on a regular website.' });
        return;
      }
      
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: 'png',
        quality: 100
      });

      // Inject annotation overlay
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: this.showAnnotationOverlay,
          args: [dataUrl]
        });
      } catch (injectionError) {
        console.warn('Could not inject annotation overlay:', injectionError);
        
        // Try content script fallback
        try {
          await chrome.tabs.sendMessage(tab.id, {
            action: 'showAnnotationOverlay',
            dataUrl: dataUrl
          });
        } catch (messageError) {
          console.warn('Content script not available, trying alternative method');
          
          // Create a simple notification instead of opening new tab
          if (chrome.notifications) {
            chrome.notifications.create({
              type: 'basic',
              iconUrl: 'assets/icon48.png',
              title: 'Screenshot Captured',
              message: 'Screenshot captured successfully. Check your downloads or dashboard.'
            });
          }
          
          // Still try to upload if auto-upload is enabled
          if (this.settings && this.settings.autoUpload) {
            this.uploadScreenshot({ dataUrl, title: 'Quick Screenshot' }, () => {});
          }
        }
      }

      sendResponse({ success: true, dataUrl });
    } catch (error) {
      console.error('Capture error:', error);
      
      let errorMessage = 'Failed to capture screenshot';
      if (error.message.includes('Cannot access')) {
        errorMessage = 'Cannot capture screenshots on this page. Try on a regular website.';
      } else if (error.message.includes('permission')) {
        errorMessage = 'Permission denied. Please reload the page and try again.';
      }
      
      sendResponse({ error: errorMessage });
    }
  }

  async captureSelection(request, sendResponse) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Check if we can capture this tab
      if (!tab || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://') || tab.url.startsWith('moz-extension://')) {
        sendResponse({ error: 'Cannot capture screenshots on browser pages. Please try on a regular website.' });
        return;
      }
      
      // Validate coordinates
      if (!request.coordinates || request.coordinates.width < 1 || request.coordinates.height < 1) {
        sendResponse({ error: 'Invalid selection coordinates' });
        return;
      }
      
      // First capture the full visible tab
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: 'png',
        quality: 100
      });

      // Then crop based on selection coordinates
      const croppedDataUrl = await this.cropImage(dataUrl, request.coordinates);
      
      // Inject annotation overlay
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: this.showAnnotationOverlay,
          args: [croppedDataUrl]
        });
      } catch (injectionError) {
        console.warn('Could not inject annotation overlay:', injectionError);
        
        // Notify user that screenshot was captured
        if (chrome.notifications) {
          chrome.notifications.create({
            type: 'basic',
            iconUrl: 'assets/icon48.png',
            title: 'Screenshot Captured',
            message: 'Selected area captured successfully!'
          });
        }
        
        // Auto-upload if enabled
        if (this.settings && this.settings.autoUpload) {
          this.uploadScreenshot({ dataUrl: croppedDataUrl, title: 'Selected Area Screenshot' }, () => {});
        }
      }

      sendResponse({ success: true, dataUrl: croppedDataUrl });
    } catch (error) {
      console.error('Selection capture error:', error);
      
      let errorMessage = 'Failed to capture selected area';
      if (error.message.includes('Cannot access')) {
        errorMessage = 'Cannot capture screenshots on this page. Try on a regular website.';
      }
      
      sendResponse({ error: errorMessage });
    }
  }

  async cropImage(dataUrl, coordinates) {
    return new Promise((resolve, reject) => {
      try {
        // Ensure coordinates are valid
        const x = Math.max(0, Math.floor(coordinates.x));
        const y = Math.max(0, Math.floor(coordinates.y));
        const width = Math.max(1, Math.floor(coordinates.width));
        const height = Math.max(1, Math.floor(coordinates.height));
        
        const canvas = new OffscreenCanvas(width, height);
        const ctx = canvas.getContext('2d');
        
        const img = new Image();
        img.onload = () => {
          try {
            // Ensure coordinates don't exceed image bounds
            const maxWidth = Math.min(width, img.width - x);
            const maxHeight = Math.min(height, img.height - y);
            
            if (maxWidth <= 0 || maxHeight <= 0) {
              reject(new Error('Invalid crop coordinates'));
              return;
            }
            
            ctx.drawImage(
              img,
              x, y, maxWidth, maxHeight,
              0, 0, maxWidth, maxHeight
            );
            
            canvas.convertToBlob({ type: 'image/png' }).then(blob => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result);
              reader.onerror = () => reject(new Error('Failed to read cropped image'));
              reader.readAsDataURL(blob);
            }).catch(reject);
          } catch (error) {
            reject(error);
          }
        };
        
        img.onerror = () => reject(new Error('Failed to load image for cropping'));
        img.src = dataUrl;
      } catch (error) {
        reject(error);
      }
    });
  }

  async uploadScreenshot(request, sendResponse) {
    try {
      const authToken = await this.getStoredAuthToken();
      if (!authToken) {
        sendResponse({ error: 'Not authenticated' });
        return;
      }

      const formData = new FormData();
      
      // Convert base64 to blob
      const response = await fetch(request.dataUrl);
      const blob = await response.blob();
      
      formData.append('screenshot', blob, 'screenshot.png');
      formData.append('metadata', JSON.stringify({
        title: request.title || 'Untitled Screenshot',
        tags: request.tags || [],
        folder: request.folder || 'default'
      }));

      const uploadResponse = await fetch('http://localhost:3000/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`
        },
        body: formData
      });

      const result = await uploadResponse.json();
      
      if (uploadResponse.ok) {
        sendResponse({ success: true, url: result.shareUrl, id: result.id });
      } else {
        sendResponse({ error: result.message || 'Upload failed' });
      }
    } catch (error) {
      console.error('Upload error:', error);
      sendResponse({ error: error.message });
    }
  }

  async getAuthToken(sendResponse) {
    try {
      const token = await this.getStoredAuthToken();
      sendResponse({ token });
    } catch (error) {
      sendResponse({ error: error.message });
    }
  }

  async setAuthToken(token, sendResponse) {
    try {
      await chrome.storage.local.set({ authToken: token });
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ error: error.message });
    }
  }

  async getStoredAuthToken() {
    const result = await chrome.storage.local.get(['authToken']);
    return result.authToken;
  }

  // Functions to be injected into content scripts
  enableSelectionMode() {
    if (window.screenshotSelectionMode) return;
    
    window.screenshotSelectionMode = true;
    
    const overlay = document.createElement('div');
    overlay.id = 'screenshot-selection-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.3);
      cursor: crosshair;
      z-index: 999999;
      user-select: none;
    `;
    
    let isSelecting = false;
    let startX, startY;
    let selectionBox;
    
    overlay.addEventListener('mousedown', (e) => {
      isSelecting = true;
      startX = e.clientX;
      startY = e.clientY;
      
      selectionBox = document.createElement('div');
      selectionBox.style.cssText = `
        position: fixed;
        border: 2px dashed #007cff;
        background: rgba(0, 124, 255, 0.1);
        z-index: 1000000;
        pointer-events: none;
      `;
      document.body.appendChild(selectionBox);
    });
    
    overlay.addEventListener('mousemove', (e) => {
      if (!isSelecting) return;
      
      const currentX = e.clientX;
      const currentY = e.clientY;
      
      const left = Math.min(startX, currentX);
      const top = Math.min(startY, currentY);
      const width = Math.abs(currentX - startX);
      const height = Math.abs(currentY - startY);
      
      selectionBox.style.left = left + 'px';
      selectionBox.style.top = top + 'px';
      selectionBox.style.width = width + 'px';
      selectionBox.style.height = height + 'px';
    });
    
    overlay.addEventListener('mouseup', (e) => {
      if (!isSelecting) return;
      
      const endX = e.clientX;
      const endY = e.clientY;
      
      const coordinates = {
        x: Math.min(startX, endX),
        y: Math.min(startY, endY),
        width: Math.abs(endX - startX),
        height: Math.abs(endY - startY)
      };
      
      // Clean up
      overlay.remove();
      if (selectionBox) selectionBox.remove();
      window.screenshotSelectionMode = false;
      
      // Send coordinates to background script
      chrome.runtime.sendMessage({
        action: 'captureSelection',
        coordinates
      });
    });
    
    overlay.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        overlay.remove();
        if (selectionBox) selectionBox.remove();
        window.screenshotSelectionMode = false;
      }
    });
    
    document.body.appendChild(overlay);
    overlay.focus();
    overlay.tabIndex = -1;
  }

  showAnnotationOverlay(dataUrl) {
    // Enhanced annotation overlay with better fallbacks
    try {
      if (window.annotationOverlay) {
        window.annotationOverlay.show(dataUrl);
      } else {
        // Fallback - inject the overlay if not already present
        const event = new CustomEvent('showAnnotationOverlay', {
          detail: { dataUrl }
        });
        document.dispatchEvent(event);
      }
    } catch (error) {
      console.error('Failed to show annotation overlay:', error);
      
      // Final fallback - create a simple download link
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `screenshot-${Date.now()}.png`;
      link.style.position = 'fixed';
      link.style.top = '20px';
      link.style.right = '20px';
      link.style.background = 'rgba(0, 0, 0, 0.8)';
      link.style.color = 'white';
      link.style.padding = '10px';
      link.style.borderRadius = '5px';
      link.style.textDecoration = 'none';
      link.style.zIndex = '999999';
      link.textContent = 'Download Screenshot';
      
      document.body.appendChild(link);
      
      // Auto-remove after 5 seconds
      setTimeout(() => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
      }, 5000);
    }
  }
}

// Initialize the screenshot capture system
new ScreenshotCapture();
