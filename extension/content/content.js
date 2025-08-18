// Content script for annotation overlay management
class AnnotationManager {
  constructor() {
    this.overlay = null;
    this.shadowRoot = null;
    this.currentScreenshot = null;
    this.annotations = [];
    this.isActive = false;
    
    this.setupEventListeners();
    this.loadReactBundle();
  }

  setupEventListeners() {
    // Listen for custom events from background script
    document.addEventListener('showAnnotationOverlay', (e) => {
      this.showOverlay(e.detail.dataUrl);
    });

    // Listen for keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        this.requestScreenshot();
      }
      
      if (e.key === 'Escape' && this.isActive) {
        this.hideOverlay();
      }
    });

    // Listen for messages from background script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'showAnnotationOverlay') {
        this.showOverlay(request.dataUrl);
        sendResponse({ success: true });
      }
    });
  }

  async loadReactBundle() {
    try {
      // Load the bundled React component
      const scriptUrl = chrome.runtime.getURL('content/annotation-overlay.js');
      const script = document.createElement('script');
      script.src = scriptUrl;
      script.type = 'module';
      document.head.appendChild(script);
    } catch (error) {
      console.error('Failed to load React bundle:', error);
    }
  }

  requestScreenshot() {
    chrome.runtime.sendMessage({ action: 'captureVisibleTab' });
  }

  showOverlay(dataUrl) {
    if (this.isActive) {
      this.hideOverlay();
    }

    this.currentScreenshot = dataUrl;
    this.createShadowOverlay();
    this.isActive = true;
  }

  hideOverlay() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
      this.shadowRoot = null;
      this.isActive = false;
    }
  }

  createShadowOverlay() {
    // Create overlay container
    this.overlay = document.createElement('div');
    this.overlay.id = 'screenshot-annotation-overlay';
    
    // Create shadow DOM to avoid CSS conflicts
    this.shadowRoot = this.overlay.attachShadow({ mode: 'closed' });
    
    // Load CSS
    const cssUrl = chrome.runtime.getURL('content/annotation-overlay.css');
    const linkElement = document.createElement('link');
    linkElement.rel = 'stylesheet';
    linkElement.href = cssUrl;
    this.shadowRoot.appendChild(linkElement);

    // Create main container
    const container = document.createElement('div');
    container.className = 'annotation-container';
    
    // Create backdrop
    const backdrop = document.createElement('div');
    backdrop.className = 'annotation-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.hideOverlay();
      }
    });
    
    // Create main panel
    const panel = document.createElement('div');
    panel.className = 'annotation-panel';
    
    // Create screenshot canvas
    const canvas = document.createElement('canvas');
    canvas.className = 'screenshot-canvas';
    
    // Create toolbar
    const toolbar = this.createToolbar();
    
    // Create sidebar
    const sidebar = this.createSidebar();
    
    // Assemble the UI
    panel.appendChild(toolbar);
    panel.appendChild(canvas);
    panel.appendChild(sidebar);
    backdrop.appendChild(panel);
    container.appendChild(backdrop);
    this.shadowRoot.appendChild(container);
    
    // Add to page
    document.body.appendChild(this.overlay);
    
    // Load screenshot onto canvas
    this.loadScreenshotOnCanvas(canvas);
    
    // Initialize annotation tools
    this.initializeAnnotationTools(canvas);
  }

  createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'annotation-toolbar';
    
    const tools = [
      { id: 'arrow', icon: '↗', title: 'Arrow' },
      { id: 'text', icon: 'T', title: 'Text' },
      { id: 'rectangle', icon: '▢', title: 'Rectangle' },
      { id: 'blur', icon: '◐', title: 'Blur' },
      { id: 'pixelate', icon: '▦', title: 'Pixelate' }
    ];
    
    tools.forEach(tool => {
      const button = document.createElement('button');
      button.className = 'tool-button';
      button.dataset.tool = tool.id;
      button.innerHTML = tool.icon;
      button.title = tool.title;
      button.addEventListener('click', () => this.selectTool(tool.id));
      toolbar.appendChild(button);
    });
    
    // Add separator
    const separator = document.createElement('div');
    separator.className = 'toolbar-separator';
    toolbar.appendChild(separator);
    
    // Add save/cancel buttons
    const saveButton = document.createElement('button');
    saveButton.className = 'action-button save-button';
    saveButton.textContent = 'Save & Share';
    saveButton.addEventListener('click', () => this.saveScreenshot());
    toolbar.appendChild(saveButton);
    
    const cancelButton = document.createElement('button');
    cancelButton.className = 'action-button cancel-button';
    cancelButton.textContent = 'Cancel';
    cancelButton.addEventListener('click', () => this.hideOverlay());
    toolbar.appendChild(cancelButton);
    
    return toolbar;
  }

  createSidebar() {
    const sidebar = document.createElement('div');
    sidebar.className = 'annotation-sidebar';
    
    // Title input
    const titleSection = document.createElement('div');
    titleSection.className = 'sidebar-section';
    
    const titleLabel = document.createElement('label');
    titleLabel.textContent = 'Title:';
    titleLabel.className = 'sidebar-label';
    
    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'title-input';
    titleInput.placeholder = 'Screenshot title...';
    titleInput.value = 'Screenshot ' + new Date().toLocaleString();
    
    titleSection.appendChild(titleLabel);
    titleSection.appendChild(titleInput);
    
    // Tags input
    const tagsSection = document.createElement('div');
    tagsSection.className = 'sidebar-section';
    
    const tagsLabel = document.createElement('label');
    tagsLabel.textContent = 'Tags:';
    tagsLabel.className = 'sidebar-label';
    
    const tagsInput = document.createElement('input');
    tagsInput.type = 'text';
    tagsInput.className = 'tags-input';
    tagsInput.placeholder = 'Enter tags separated by commas...';
    
    tagsSection.appendChild(tagsLabel);
    tagsSection.appendChild(tagsInput);
    
    // Folder select
    const folderSection = document.createElement('div');
    folderSection.className = 'sidebar-section';
    
    const folderLabel = document.createElement('label');
    folderLabel.textContent = 'Folder:';
    folderLabel.className = 'sidebar-label';
    
    const folderSelect = document.createElement('select');
    folderSelect.className = 'folder-select';
    
    const defaultOption = document.createElement('option');
    defaultOption.value = 'default';
    defaultOption.textContent = 'Default';
    folderSelect.appendChild(defaultOption);
    
    folderSection.appendChild(folderLabel);
    folderSection.appendChild(folderSelect);
    
    sidebar.appendChild(titleSection);
    sidebar.appendChild(tagsSection);
    sidebar.appendChild(folderSection);
    
    return sidebar;
  }

  loadScreenshotOnCanvas(canvas) {
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      
      // Set canvas size to image size
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw the screenshot
      ctx.drawImage(img, 0, 0);
      
      // Initialize canvas for annotations
      this.canvasContext = ctx;
      this.originalImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    };
    img.src = this.currentScreenshot;
  }

  initializeAnnotationTools(canvas) {
    this.selectedTool = 'arrow';
    this.isDrawing = false;
    this.startPos = { x: 0, y: 0 };
    this.currentAnnotation = null;
    
    canvas.addEventListener('mousedown', (e) => this.startAnnotation(e));
    canvas.addEventListener('mousemove', (e) => this.updateAnnotation(e));
    canvas.addEventListener('mouseup', (e) => this.endAnnotation(e));
  }

  selectTool(toolId) {
    this.selectedTool = toolId;
    
    // Update UI to show selected tool
    const buttons = this.shadowRoot.querySelectorAll('.tool-button');
    buttons.forEach(btn => btn.classList.remove('active'));
    
    const selectedButton = this.shadowRoot.querySelector(`[data-tool="${toolId}"]`);
    if (selectedButton) {
      selectedButton.classList.add('active');
    }
  }

  startAnnotation(e) {
    if (!this.canvasContext) return;
    
    this.isDrawing = true;
    const rect = e.target.getBoundingClientRect();
    this.startPos = {
      x: (e.clientX - rect.left) * (e.target.width / rect.width),
      y: (e.clientY - rect.top) * (e.target.height / rect.height)
    };
    
    this.currentAnnotation = {
      tool: this.selectedTool,
      startPos: { ...this.startPos },
      endPos: { ...this.startPos }
    };
  }

  updateAnnotation(e) {
    if (!this.isDrawing || !this.canvasContext) return;
    
    const rect = e.target.getBoundingClientRect();
    const currentPos = {
      x: (e.clientX - rect.left) * (e.target.width / rect.width),
      y: (e.clientY - rect.top) * (e.target.height / rect.height)
    };
    
    this.currentAnnotation.endPos = currentPos;
    
    // Redraw canvas with all annotations
    this.redrawCanvas();
  }

  endAnnotation(e) {
    if (!this.isDrawing) return;
    
    this.isDrawing = false;
    
    if (this.currentAnnotation) {
      // Add completed annotation to the list
      this.annotations.push({ ...this.currentAnnotation });
      this.currentAnnotation = null;
    }
  }

  redrawCanvas() {
    if (!this.canvasContext) return;
    
    // Clear canvas and redraw original image
    this.canvasContext.putImageData(this.originalImageData, 0, 0);
    
    // Draw all completed annotations
    this.annotations.forEach(annotation => {
      this.drawAnnotation(annotation);
    });
    
    // Draw current annotation if drawing
    if (this.currentAnnotation) {
      this.drawAnnotation(this.currentAnnotation);
    }
  }

  drawAnnotation(annotation) {
    const ctx = this.canvasContext;
    const { tool, startPos, endPos } = annotation;
    
    ctx.strokeStyle = '#ff0000';
    ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
    ctx.lineWidth = 2;
    
    switch (tool) {
      case 'arrow':
        this.drawArrow(ctx, startPos, endPos);
        break;
      case 'rectangle':
        this.drawRectangle(ctx, startPos, endPos);
        break;
      case 'blur':
        this.applyBlur(ctx, startPos, endPos);
        break;
      case 'pixelate':
        this.applyPixelate(ctx, startPos, endPos);
        break;
    }
  }

  drawArrow(ctx, start, end) {
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const length = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
    
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    
    // Arrow head
    const headLength = 15;
    ctx.lineTo(
      end.x - headLength * Math.cos(angle - Math.PI / 6),
      end.y - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLength * Math.cos(angle + Math.PI / 6),
      end.y - headLength * Math.sin(angle + Math.PI / 6)
    );
    
    ctx.stroke();
  }

  drawRectangle(ctx, start, end) {
    const width = end.x - start.x;
    const height = end.y - start.y;
    
    ctx.beginPath();
    ctx.rect(start.x, start.y, width, height);
    ctx.stroke();
  }

  applyBlur(ctx, start, end) {
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    
    // Simple blur effect using canvas filter
    ctx.filter = 'blur(10px)';
    const imageData = ctx.getImageData(x, y, width, height);
    ctx.putImageData(imageData, x, y);
    ctx.filter = 'none';
  }

  applyPixelate(ctx, start, end) {
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    
    const pixelSize = 10;
    const imageData = ctx.getImageData(x, y, width, height);
    
    // Pixelate effect
    for (let py = 0; py < height; py += pixelSize) {
      for (let px = 0; px < width; px += pixelSize) {
        const pixelIndex = (py * width + px) * 4;
        const r = imageData.data[pixelIndex];
        const g = imageData.data[pixelIndex + 1];
        const b = imageData.data[pixelIndex + 2];
        
        // Fill pixel block with same color
        for (let dy = 0; dy < pixelSize && py + dy < height; dy++) {
          for (let dx = 0; dx < pixelSize && px + dx < width; dx++) {
            const index = ((py + dy) * width + (px + dx)) * 4;
            imageData.data[index] = r;
            imageData.data[index + 1] = g;
            imageData.data[index + 2] = b;
          }
        }
      }
    }
    
    ctx.putImageData(imageData, x, y);
  }

  async saveScreenshot() {
    try {
      // Get canvas data
      const canvas = this.shadowRoot.querySelector('.screenshot-canvas');
      const dataUrl = canvas.toDataURL('image/png');
      
      // Get metadata
      const title = this.shadowRoot.querySelector('.title-input').value;
      const tags = this.shadowRoot.querySelector('.tags-input').value.split(',').map(tag => tag.trim()).filter(tag => tag);
      const folder = this.shadowRoot.querySelector('.folder-select').value;
      
      // Upload screenshot
      chrome.runtime.sendMessage({
        action: 'uploadScreenshot',
        dataUrl,
        title,
        tags,
        folder
      }, (response) => {
        if (response.success) {
          this.showSuccessMessage(response.url);
          this.hideOverlay();
        } else {
          this.showErrorMessage(response.error);
        }
      });
      
    } catch (error) {
      console.error('Save error:', error);
      this.showErrorMessage('Failed to save screenshot');
    }
  }

  showSuccessMessage(url) {
    // Create temporary notification
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #4CAF50;
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      z-index: 1000001;
      font-family: Arial, sans-serif;
    `;
    notification.textContent = `Screenshot saved! URL copied to clipboard.`;
    
    document.body.appendChild(notification);
    
    // Copy URL to clipboard
    navigator.clipboard.writeText(url);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  showErrorMessage(error) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #f44336;
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      z-index: 1000001;
      font-family: Arial, sans-serif;
    `;
    notification.textContent = `Error: ${error}`;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 5000);
  }
}

// Initialize the annotation manager
window.annotationOverlay = new AnnotationManager();
