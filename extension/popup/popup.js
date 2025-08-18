// Popup JavaScript functionality
class PopupManager {
  constructor() {
    this.currentUser = null;
    this.settings = {
      autoUpload: true,
      copyToClipboard: true,
      defaultFolder: 'default'
    };
    
    this.init();
  }

  async init() {
    this.bindEvents();
    await this.loadSettings();
    await this.checkAuthStatus();
    await this.loadRecentScreenshots();
  }

  bindEvents() {
    // Capture buttons
    document.getElementById('captureVisible').addEventListener('click', () => {
      this.captureVisibleTab();
    });

    document.getElementById('captureSelection').addEventListener('click', () => {
      this.captureSelection();
    });

    // Auth form toggles
    document.getElementById('showRegister').addEventListener('click', (e) => {
      e.preventDefault();
      this.showRegisterForm();
    });

    document.getElementById('showLogin').addEventListener('click', (e) => {
      e.preventDefault();
      this.showLoginForm();
    });

    // Auth forms
    document.getElementById('loginFormElement').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleLogin();
    });

    document.getElementById('registerFormElement').addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleRegister();
    });

    document.getElementById('signOut').addEventListener('click', () => {
      this.handleSignOut();
    });

    // Settings
    document.getElementById('autoUpload').addEventListener('change', (e) => {
      this.updateSetting('autoUpload', e.target.checked);
    });

    document.getElementById('copyToClipboard').addEventListener('change', (e) => {
      this.updateSetting('copyToClipboard', e.target.checked);
    });

    document.getElementById('defaultFolder').addEventListener('change', (e) => {
      this.updateSetting('defaultFolder', e.target.value);
    });

    // Footer links
    document.getElementById('openDashboard').addEventListener('click', (e) => {
      e.preventDefault();
      this.openDashboard();
    });

    document.getElementById('openHelp').addEventListener('click', (e) => {
      e.preventDefault();
      this.openHelp();
    });

    // Toast close buttons
    document.getElementById('closeError').addEventListener('click', () => {
      this.hideToast('error');
    });

    document.getElementById('closeSuccess').addEventListener('click', () => {
      this.hideToast('success');
    });
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['settings']);
      if (result.settings) {
        this.settings = { ...this.settings, ...result.settings };
        this.applySettings();
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  }

  applySettings() {
    document.getElementById('autoUpload').checked = this.settings.autoUpload;
    document.getElementById('copyToClipboard').checked = this.settings.copyToClipboard;
    document.getElementById('defaultFolder').value = this.settings.defaultFolder;
  }

  async updateSetting(key, value) {
    this.settings[key] = value;
    try {
      await chrome.storage.local.set({ settings: this.settings });
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  }

  async checkAuthStatus() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAuthToken' });
      
      if (response.token) {
        // Validate token with backend
        const userResponse = await fetch('http://localhost:3000/api/auth/me', {
          headers: {
            'Authorization': `Bearer ${response.token}`
          }
        });

        if (userResponse.ok) {
          const userData = await userResponse.json();
          this.setAuthenticatedState(userData.user);
        } else {
          this.setUnauthenticatedState();
        }
      } else {
        this.setUnauthenticatedState();
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      this.setUnauthenticatedState();
    }
  }

  setAuthenticatedState(user) {
    this.currentUser = user;
    
    // Update auth status
    const statusText = document.querySelector('.status-text');
    statusText.textContent = `Signed in as ${user.name}`;
    statusText.classList.add('authenticated');

    // Show user info, hide auth forms
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('authSuccess').classList.remove('hidden');

    // Update user info
    document.getElementById('userName').textContent = user.name;
    document.getElementById('userEmail').textContent = user.email;
  }

  setUnauthenticatedState() {
    this.currentUser = null;
    
    // Update auth status
    const statusText = document.querySelector('.status-text');
    statusText.textContent = 'Not logged in';
    statusText.classList.remove('authenticated');

    // Show login form, hide others
    document.getElementById('loginForm').classList.remove('hidden');
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('authSuccess').classList.add('hidden');
  }

  showRegisterForm() {
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('registerForm').classList.remove('hidden');
  }

  showLoginForm() {
    document.getElementById('registerForm').classList.add('hidden');
    document.getElementById('loginForm').classList.remove('hidden');
  }

  async handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    this.showLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Store token
        await chrome.runtime.sendMessage({ 
          action: 'setAuthToken', 
          token: data.token 
        });

        this.setAuthenticatedState(data.user);
        this.showToast('success', 'Successfully signed in!');
        await this.loadRecentScreenshots();
      } else {
        this.showToast('error', data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      this.showToast('error', 'Network error. Please try again.');
    } finally {
      this.showLoading(false);
    }
  }

  async handleRegister() {
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;

    this.showLoading(true);

    try {
      const response = await fetch('http://localhost:3000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (response.ok) {
        // Store token
        await chrome.runtime.sendMessage({ 
          action: 'setAuthToken', 
          token: data.token 
        });

        this.setAuthenticatedState(data.user);
        this.showToast('success', 'Account created successfully!');
        await this.loadRecentScreenshots();
      } else {
        this.showToast('error', data.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      this.showToast('error', 'Network error. Please try again.');
    } finally {
      this.showLoading(false);
    }
  }

  async handleSignOut() {
    try {
      await chrome.runtime.sendMessage({ action: 'setAuthToken', token: null });
      this.setUnauthenticatedState();
      this.showToast('success', 'Signed out successfully');
      this.clearRecentScreenshots();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  async captureVisibleTab() {
    this.showLoading(true);
    
    try {
      // Close popup and trigger capture
      window.close();
      
      chrome.runtime.sendMessage({ action: 'captureVisibleTab' });
    } catch (error) {
      console.error('Capture error:', error);
      this.showToast('error', 'Failed to capture screenshot');
    } finally {
      this.showLoading(false);
    }
  }

  async captureSelection() {
    this.showLoading(true);
    
    try {
      // Close popup and trigger selection mode
      window.close();
      
      // Get current tab and inject selection mode
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          if (window.screenshotSelectionMode) return;
          
          window.screenshotSelectionMode = true;
          
          const overlay = document.createElement('div');
          overlay.id = 'screenshot-selection-overlay';
          overlay.style.cssText = `
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            background: rgba(0, 0, 0, 0.3) !important;
            cursor: crosshair !important;
            z-index: 999999 !important;
            user-select: none !important;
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
      });
      
    } catch (error) {
      console.error('Selection capture error:', error);
      this.showToast('error', 'Failed to start selection mode');
    } finally {
      this.showLoading(false);
    }
  }

  async loadRecentScreenshots() {
    const recentList = document.getElementById('recentList');
    
    if (!this.currentUser) {
      recentList.innerHTML = `
        <div class="recent-item">
          <span>Sign in to view recent screenshots</span>
        </div>
      `;
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({ action: 'getAuthToken' });
      
      if (!response.token) {
        this.setUnauthenticatedState();
        return;
      }

      const screenshotsResponse = await fetch('http://localhost:3000/api/screenshots?limit=5', {
        headers: {
          'Authorization': `Bearer ${response.token}`
        }
      });

      if (screenshotsResponse.ok) {
        const data = await screenshotsResponse.json();
        this.displayRecentScreenshots(data.screenshots);
      } else {
        recentList.innerHTML = `
          <div class="recent-item">
            <span>Failed to load screenshots</span>
          </div>
        `;
      }
    } catch (error) {
      console.error('Failed to load recent screenshots:', error);
      recentList.innerHTML = `
        <div class="recent-item">
          <span>Error loading screenshots</span>
        </div>
      `;
    }
  }

  displayRecentScreenshots(screenshots) {
    const recentList = document.getElementById('recentList');
    
    if (screenshots.length === 0) {
      recentList.innerHTML = `
        <div class="recent-item">
          <span>No screenshots yet</span>
        </div>
      `;
      return;
    }

    recentList.innerHTML = screenshots.map(screenshot => `
      <div class="recent-item" data-id="${screenshot._id}" data-url="${screenshot.shareUrl}">
        <img class="recent-thumbnail" src="${screenshot.thumbnailUrl || screenshot.imageUrl}" alt="${screenshot.title}">
        <div class="recent-info">
          <div class="recent-title">${screenshot.title}</div>
          <div class="recent-date">${new Date(screenshot.createdAt).toLocaleDateString()}</div>
        </div>
      </div>
    `).join('');

    // Add click handlers
    recentList.querySelectorAll('.recent-item[data-url]').forEach(item => {
      item.addEventListener('click', () => {
        const url = item.dataset.url;
        chrome.tabs.create({ url });
      });
    });
  }

  clearRecentScreenshots() {
    const recentList = document.getElementById('recentList');
    recentList.innerHTML = `
      <div class="recent-item">
        <span>Sign in to view recent screenshots</span>
      </div>
    `;
  }

  openDashboard() {
    if (this.currentUser) {
      chrome.tabs.create({ url: 'http://localhost:3000/dashboard' });
    } else {
      this.showToast('error', 'Please sign in to access dashboard');
    }
  }

  openHelp() {
    chrome.tabs.create({ url: 'http://localhost:3000/help' });
  }

  showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (show) {
      overlay.classList.remove('hidden');
    } else {
      overlay.classList.add('hidden');
    }
  }

  showToast(type, message) {
    const toast = document.getElementById(`${type}Toast`);
    const messageElement = document.getElementById(`${type}Message`);
    
    messageElement.textContent = message;
    toast.classList.remove('hidden');
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
      this.hideToast(type);
    }, 3000);
  }

  hideToast(type) {
    const toast = document.getElementById(`${type}Toast`);
    toast.classList.add('hidden');
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});
