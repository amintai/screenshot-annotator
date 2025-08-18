// Background service worker for screenshot capture
class ScreenshotCapture {
  constructor() {
    this.setupMessageListeners();
    this.setupContextMenus();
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
      
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: 'png',
        quality: 100
      });

      // Inject annotation overlay
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: this.showAnnotationOverlay,
        args: [dataUrl]
      });

      sendResponse({ success: true, dataUrl });
    } catch (error) {
      console.error('Capture error:', error);
      sendResponse({ error: error.message });
    }
  }

  async captureSelection(request, sendResponse) {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // First capture the full visible tab
      const dataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, {
        format: 'png',
        quality: 100
      });

      // Then crop based on selection coordinates
      if (request.coordinates) {
        const croppedDataUrl = await this.cropImage(dataUrl, request.coordinates);
        
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: this.showAnnotationOverlay,
          args: [croppedDataUrl]
        });

        sendResponse({ success: true, dataUrl: croppedDataUrl });
      } else {
        sendResponse({ error: 'No selection coordinates provided' });
      }
    } catch (error) {
      console.error('Selection capture error:', error);
      sendResponse({ error: error.message });
    }
  }

  async cropImage(dataUrl, coordinates) {
    return new Promise((resolve) => {
      const canvas = new OffscreenCanvas(coordinates.width, coordinates.height);
      const ctx = canvas.getContext('2d');
      
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(
          img,
          coordinates.x, coordinates.y, coordinates.width, coordinates.height,
          0, 0, coordinates.width, coordinates.height
        );
        
        canvas.convertToBlob({ type: 'image/png' }).then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result);
          reader.readAsDataURL(blob);
        });
      };
      img.src = dataUrl;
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
    // This will be enhanced when we create the React overlay
    if (window.annotationOverlay) {
      window.annotationOverlay.show(dataUrl);
    } else {
      // Fallback - inject the overlay if not already present
      const event = new CustomEvent('showAnnotationOverlay', {
        detail: { dataUrl }
      });
      document.dispatchEvent(event);
    }
  }
}

// Initialize the screenshot capture system
new ScreenshotCapture();
