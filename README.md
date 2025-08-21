# Screenshot Annotator - Chrome Extension with Cloud Sync

A powerful Chrome extension for capturing, annotating, and sharing screenshots with cloud storage and instant sharing capabilities.

## 🚀 Features

### Chrome Extension
- **Quick Capture**: Capture visible area or select specific regions
- **Rich Annotations**: Add arrows, text, rectangles, blur, and pixelate effects
- **Keyboard Shortcuts**: `Ctrl+Shift+S` for quick capture
- **Shadow DOM**: Isolated UI that doesn't conflict with website styles
- **Instant Sharing**: Generate shareable URLs automatically

### Backend API
- **User Authentication**: JWT-based auth with secure password hashing
- **Cloud Storage**: Cloudinary integration for image hosting
- **Usage Limits**: Tiered plans (Free, Pro, Enterprise) with usage tracking
- **Organization**: Folders and tags for screenshot organization
- **Analytics**: View counts, download tracking, and usage statistics
- **Public Sharing**: Share screenshots with custom URLs

### Tech Stack
- **Frontend**: Chrome Extension (Manifest V3), Vanilla JavaScript, CSS3
- **Backend**: Node.js, Express.js, MongoDB, Cloudinary
- **Authentication**: JWT tokens with secure storage
- **Database**: MongoDB with Mongoose ODM
- **File Storage**: Cloudinary for image hosting and optimization

## 📁 Project Structure

```
screenshot-annotator/
├── extension/                 # Chrome Extension
│   ├── manifest.json         # Extension manifest (V3)
│   ├── background/           # Service worker
│   │   └── background.js     # Screenshot capture logic
│   ├── content/             # Content scripts
│   │   ├── content.js       # Annotation manager
│   │   └── annotation-overlay.css
│   ├── popup/               # Extension popup
│   │   ├── popup.html       # Popup interface
│   │   ├── popup.css        # Popup styles
│   │   └── popup.js         # Popup functionality
│   └── assets/              # Icons and static files
├── backend/                 # Node.js API Server
│   ├── server.js           # Main server file
│   ├── models/             # Database models
│   │   ├── User.js         # User model
│   │   └── Screenshot.js   # Screenshot model
│   ├── routes/             # API routes
│   │   ├── auth.js         # Authentication routes
│   │   ├── screenshots.js  # Screenshot management
│   │   └── user.js         # User management
│   ├── middleware/         # Custom middleware
│   │   ├── auth.js         # Authentication middleware
│   │   └── errorHandler.js # Error handling
│   ├── config/             # Configuration
│   │   ├── database.js     # MongoDB connection
│   │   └── cloudinary.js   # Cloudinary setup
│   └── .env               # Environment variables
└── shared/                # Shared utilities
```

## 🛠️ Setup Instructions

### Prerequisites
- Node.js (v16+)
- MongoDB (local or cloud)
- Cloudinary account (free tier available)
- Chrome browser for testing

### 1. Clone the Repository
```bash
git clone <repository-url>
cd screenshot-annotator
```

### 2. Backend Setup

#### Install Dependencies
```bash
cd backend
npm install
```

#### Configure Environment
1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update `.env` with your configuration:
```env
# Database
MONGODB_URI=mongodb://localhost:27017/screenshot-annotator

# JWT Secret (generate a secure random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Cloudinary (sign up at cloudinary.com)
CLOUDINARY_CLOUD_NAME=your-cloudinary-cloud-name
CLOUDINARY_API_KEY=your-cloudinary-api-key
CLOUDINARY_API_SECRET=your-cloudinary-api-secret
```

#### Start MongoDB
```bash
# If using local MongoDB
mongod

# Or use MongoDB Atlas cloud service
```

#### Start the Backend Server
```bash
npm run dev
# Server will start on http://localhost:3000
```

### 3. Extension Setup

#### Install Chrome Extension
1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode" (top right toggle)
3. Click "Load unpacked"
4. Select the `extension` folder from this project

#### Test the Extension
1. Click the extension icon in Chrome toolbar
2. Create an account or sign in
3. Try capturing a screenshot with `Ctrl+Shift+S`
4. Annotate and save your first screenshot

### 4. Development Workflow

#### Backend Development
```bash
cd backend
npm run dev  # Starts with nodemon for auto-reload
```

#### Extension Development
- Make changes to extension files
- Go to `chrome://extensions/`
- Click the refresh icon on your extension
- Test changes in browser

## 🔧 Configuration

### Environment Variables
See `.env.example` for all available configuration options:

- **Database**: MongoDB connection string
- **Authentication**: JWT secret key
- **Storage**: Cloudinary credentials
- **Security**: CORS origins, rate limiting
- **Features**: Registration, email verification

### User Plans & Limits
- **Free**: 50 screenshots/month, 100MB storage
- **Pro**: 1,000 screenshots/month, 10GB storage  
- **Enterprise**: Unlimited screenshots and storage

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/password` - Change password

### Screenshot Endpoints
- `POST /api/screenshots/upload` - Upload screenshot
- `GET /api/screenshots` - List user screenshots
- `GET /api/screenshots/:id` - Get specific screenshot
- `PUT /api/screenshots/:id` - Update screenshot
- `DELETE /api/screenshots/:id` - Delete screenshot

### Public Endpoints
- `GET /s/:shareId` - View shared screenshot
- `GET /api/screenshots/public` - Browse public screenshots

## 🎨 Extension Features

### Capture Modes
- **Visible Tab**: Capture currently visible area
- **Selection**: Draw selection box for specific region
- **Context Menu**: Right-click options for quick capture

### Annotation Tools
- **Arrow**: Point to specific areas
- **Text**: Add text labels and comments
- **Rectangle**: Highlight rectangular regions
- **Blur**: Hide sensitive information
- **Pixelate**: Pixelate for privacy

### Organization
- **Folders**: Organize screenshots in custom folders
- **Tags**: Add searchable tags
- **Search**: Find screenshots by title, description, or tags

## 🔐 Security Features

- **JWT Authentication**: Secure token-based auth
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: Prevent API abuse
- **CORS Protection**: Controlled cross-origin requests
- **Input Validation**: Comprehensive request validation
- **Error Handling**: Secure error messages

## 🚀 Deployment

### Backend Deployment (Production)
1. Set up MongoDB Atlas or cloud MongoDB
2. Configure Cloudinary production account
3. Set production environment variables
4. Deploy to Heroku, Vercel, or your preferred platform

### Extension Publishing
1. Create Chrome Web Store developer account
2. Prepare store listing (screenshots, description)
3. Update manifest.json with production URLs
4. Upload extension package to Chrome Web Store

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

- **Issues**: Report bugs on GitHub Issues
- **Documentation**: Check this README and code comments
- **API**: Test endpoints at `http://localhost:3000/health`

## 🎯 Issues Fixed

This updated implementation addresses all the reported issues:

### ✅ 1. Processing loader visible after success API calls
- Fixed loading states in popup.js
- Proper cleanup of loading states after API calls complete
- Loading states now properly hidden on both success and error

### ✅ 2. Screenshot feature not working completely
- Enhanced background script with better error handling
- Fixed screenshot capture for both visible area and selection
- Added fallback mechanisms for content script injection
- Improved coordinate handling for area selection

### ✅ 3. Recent Screenshots loader keep running
- Fixed async loading in `loadRecentScreenshots()`
- Proper error handling and state management
- Loading states properly managed throughout the flow

### ✅ 4. User says not signed in after successful sign-in
- Fixed auth state synchronization between extension and backend
- Improved token validation and storage
- Added proper user state management

### ✅ 5. Separate page for account creation and sign in
- **NEW: Created complete React web application** (`webapp/`)
- Authentication now handled in web app, not extension popup
- Extension popup redirects to web app for authentication
- Clean separation: extension for capture, web app for management

### ✅ 6. Social Authentication
- Added Google and GitHub OAuth support
- Social auth routes in backend
- Updated User model to support multiple auth providers
- Social login buttons in React web app

## 🌐 New Web Application

A complete React web application has been added for user management:

### Location
```
webapp/                    # React Web Application
├── src/
│   ├── components/       # Reusable React components
│   ├── contexts/         # React context providers
│   ├── pages/           # Page components
│   └── App.js           # Main app component
├── package.json         # Web app dependencies
└── tailwind.config.js   # Tailwind CSS config
```

### Features
- **Authentication**: Login, Register with social providers
- **Dashboard**: Manage screenshots and account
- **Responsive Design**: Mobile-friendly interface
- **Modern UI**: Tailwind CSS with animations
- **Protected Routes**: Authentication-based navigation

### Setup Web App
```bash
cd webapp
npm install
npm start  # Runs on http://localhost:3001
```

## 📈 Roadmap

- [x] React-based web application for authentication
- [x] Social authentication (Google, GitHub)
- [ ] Advanced annotation tools (more shapes, arrows)
- [ ] Video screen recording
- [ ] Team collaboration features
- [ ] Browser extension for Firefox/Safari
- [ ] Mobile app companion
- [ ] Advanced analytics dashboard
- [ ] Webhook integrations
- [ ] API for third-party developers

---

**Happy Screenshot Annotating! 📸✨**
