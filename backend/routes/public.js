const express = require("express");
const router = express.Router();

// Example public routes
router.get("/dashboard", (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Screenshot Annotator Dashboard</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        .header { background: #007cff; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .container { max-width: 1200px; margin: 0 auto; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
        .card { border: 1px solid #ddd; border-radius: 8px; padding: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Screenshot Annotator Dashboard</h1>
          <p>Manage your screenshots and annotations</p>
        </div>
        <div class="grid">
          <div class="card">
            <h3>Recent Screenshots</h3>
            <p>View and manage your recent screenshots</p>
          </div>
          <div class="card">
            <h3>Statistics</h3>
            <p>Track your usage and activity</p>
          </div>
          <div class="card">
            <h3>Settings</h3>
            <p>Configure your preferences</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Help route
router.get('/help', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Screenshot Annotator Help</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
        .container { max-width: 800px; margin: 0 auto; }
        .header { background: #007cff; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .section { margin-bottom: 30px; padding: 20px; border: 1px solid #ddd; border-radius: 8px; }
        kbd { background: #f1f1f1; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Screenshot Annotator Help</h1>
          <p>Learn how to use the extension effectively</p>
        </div>
        
        <div class="section">
          <h2>Getting Started</h2>
          <ol>
            <li>Install the Chrome extension</li>
            <li>Create an account or sign in</li>
            <li>Click the extension icon or use <kbd>Ctrl+Shift+S</kbd> to capture</li>
            <li>Annotate your screenshot and save</li>
          </ol>
        </div>
        
        <div class="section">
          <h2>Keyboard Shortcuts</h2>
          <ul>
            <li><kbd>Ctrl+Shift+S</kbd> - Capture visible area</li>
            <li><kbd>Escape</kbd> - Cancel capture or close annotation overlay</li>
          </ul>
        </div>
        
        <div class="section">
          <h2>Annotation Tools</h2>
          <ul>
            <li><strong>Arrow:</strong> Draw arrows to point to specific areas</li>
            <li><strong>Text:</strong> Add text annotations</li>
            <li><strong>Rectangle:</strong> Highlight rectangular areas</li>
            <li><strong>Blur:</strong> Blur sensitive information</li>
            <li><strong>Pixelate:</strong> Pixelate areas for privacy</li>
          </ul>
        </div>
        
        <div class="section">
          <h2>Sharing</h2>
          <p>After saving a screenshot, you'll get a shareable URL that's automatically copied to your clipboard. Share this URL with anyone to give them access to your annotated screenshot.</p>
        </div>
      </div>
    </body>
    </html>
  `);
});


module.exports = router;
