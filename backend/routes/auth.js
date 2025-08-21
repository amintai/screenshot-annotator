const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { authenticateToken, generateToken, generateRefreshToken } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Validation rules
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', registerValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  // Check if registration is enabled
  if (process.env.ENABLE_REGISTRATION === 'false') {
    throw new AppError('Registration is currently disabled', 403, 'REGISTRATION_DISABLED');
  }

  const { name, email, password } = req.body;

  // Check if user already exists
  const existingUser = await User.findByEmail(email);
  if (existingUser) {
    throw new AppError('User with this email already exists', 400, 'USER_EXISTS');
  }

  // Create new user
  const user = new User({
    name: name.trim(),
    email: email.toLowerCase(),
    password
  });

  await user.save();

  // Create default folders
  await user.createDefaultFolders();

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update login stats
  user.loginCount += 1;
  user.lastLoginAt = new Date();
  await user.save();

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    refreshToken,
    user: user.toPublicJSON()
  });
}));

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', loginValidation, asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { email, password } = req.body;

  // Find user and include password field
  const user = await User.findByEmail(email).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Check if user is active
  if (!user.isActive) {
    throw new AppError('Account is deactivated', 401, 'ACCOUNT_DEACTIVATED');
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update login stats
  user.loginCount += 1;
  user.lastLoginAt = new Date();
  await user.save();

  res.json({
    success: true,
    message: 'Login successful',
    token,
    refreshToken,
    user: user.toPublicJSON()
  });
}));

// @route   GET /api/auth/me
// @desc    Get current user info
// @access  Private
router.get('/me', authenticateToken, asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user.toPublicJSON()
  });
}));

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  authenticateToken,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { name, email } = req.body;
  const user = req.user;

  // Update fields if provided
  if (name) user.name = name.trim();
  
  if (email && email !== user.email) {
    // Check if email is already taken
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new AppError('Email already in use', 400, 'EMAIL_TAKEN');
    }
    user.email = email.toLowerCase();
    user.emailVerified = false; // Reset email verification if email changed
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: user.toPublicJSON()
  });
}));

// @route   PUT /api/auth/password
// @desc    Update user password
// @access  Private
router.put('/password', [
  authenticateToken,
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { currentPassword, newPassword } = req.body;

  // Get user with password
  const user = await User.findById(req.userId).select('+password');
  
  // Verify current password
  const isCurrentPasswordValid = await user.comparePassword(currentPassword);
  if (!isCurrentPasswordValid) {
    throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully'
  });
}));

// @route   PUT /api/auth/preferences
// @desc    Update user preferences
// @access  Private
router.put('/preferences', [
  authenticateToken,
  body('defaultFolder')
    .optional()
    .isString()
    .trim(),
  body('autoUpload')
    .optional()
    .isBoolean(),
  body('copyToClipboard')
    .optional()
    .isBoolean(),
  body('notifications.email')
    .optional()
    .isBoolean(),
  body('notifications.browser')
    .optional()
    .isBoolean()
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const user = req.user;
  const { defaultFolder, autoUpload, copyToClipboard, notifications } = req.body;

  // Update preferences
  if (defaultFolder !== undefined) user.preferences.defaultFolder = defaultFolder;
  if (autoUpload !== undefined) user.preferences.autoUpload = autoUpload;
  if (copyToClipboard !== undefined) user.preferences.copyToClipboard = copyToClipboard;
  
  if (notifications) {
    if (notifications.email !== undefined) user.preferences.notifications.email = notifications.email;
    if (notifications.browser !== undefined) user.preferences.notifications.browser = notifications.browser;
  }

  await user.save();

  res.json({
    success: true,
    message: 'Preferences updated successfully',
    preferences: user.preferences
  });
}));

// @route   POST /api/auth/folders
// @desc    Create a new folder
// @access  Private
router.post('/folders', [
  authenticateToken,
  body('name')
    .notEmpty()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Folder name must be between 1 and 50 characters'),
  body('color')
    .optional()
    .matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Color must be a valid hex color')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { name, color = '#007cff' } = req.body;
  const user = req.user;

  // Check if folder name already exists
  const existingFolder = user.folders.find(folder => 
    folder.name.toLowerCase() === name.toLowerCase()
  );
  
  if (existingFolder) {
    throw new AppError('Folder with this name already exists', 400, 'FOLDER_EXISTS');
  }

  // Add new folder
  user.folders.push({
    name: name.trim(),
    color
  });

  await user.save();

  res.status(201).json({
    success: true,
    message: 'Folder created successfully',
    folders: user.folders
  });
}));

// @route   PUT /api/auth/folders/:folderId
// @desc    Update a folder
// @access  Private
router.put('/folders/:folderId', [
  authenticateToken,
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Folder name must be between 1 and 50 characters'),
  body('color')
    .optional()
    .matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Color must be a valid hex color')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { name, color } = req.body;
  const user = req.user;
  const folderId = req.params.folderId;

  const folder = user.folders.id(folderId);
  if (!folder) {
    throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
  }

  // Check if new name conflicts with existing folders
  if (name && name !== folder.name) {
    const existingFolder = user.folders.find(f => 
      f._id.toString() !== folderId && 
      f.name.toLowerCase() === name.toLowerCase()
    );
    
    if (existingFolder) {
      throw new AppError('Folder with this name already exists', 400, 'FOLDER_EXISTS');
    }
    
    folder.name = name.trim();
  }

  if (color) folder.color = color;

  await user.save();

  res.json({
    success: true,
    message: 'Folder updated successfully',
    folders: user.folders
  });
}));

// @route   DELETE /api/auth/folders/:folderId
// @desc    Delete a folder
// @access  Private
router.delete('/folders/:folderId', authenticateToken, asyncHandler(async (req, res) => {
  const user = req.user;
  const folderId = req.params.folderId;

  const folder = user.folders.id(folderId);
  if (!folder) {
    throw new AppError('Folder not found', 404, 'FOLDER_NOT_FOUND');
  }

  // Prevent deletion of default folder
  if (folder.name.toLowerCase() === 'default') {
    throw new AppError('Cannot delete default folder', 400, 'CANNOT_DELETE_DEFAULT');
  }

  // Remove folder
  user.folders.pull(folderId);
  await user.save();

  // Note: In a real app, you might want to move screenshots from this folder to default
  // or handle this scenario based on your business logic

  res.json({
    success: true,
    message: 'Folder deleted successfully',
    folders: user.folders
  });
}));

// @route   DELETE /api/auth/account
// @desc    Delete user account
// @access  Private
router.delete('/account', [
  authenticateToken,
  body('password')
    .notEmpty()
    .withMessage('Password is required to delete account')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { password } = req.body;

  // Get user with password
  const user = await User.findById(req.userId).select('+password');
  
  // Verify password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid password', 400, 'INVALID_PASSWORD');
  }

  // Soft delete by deactivating account
  user.isActive = false;
  await user.save();

  // In a real app, you might want to:
  // 1. Delete all user's screenshots from Cloudinary
  // 2. Mark screenshots as deleted
  // 3. Schedule permanent deletion after X days
  // 4. Send confirmation email

  res.json({
    success: true,
    message: 'Account deactivated successfully'
  });
}));

// @route   GET /api/auth/google
// @desc    Google OAuth login
// @access  Public
router.get('/google', asyncHandler(async (req, res) => {
  // In a real implementation, you would use a service like Passport.js or Auth0
  // For now, we'll redirect to a mock callback
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri = `${process.env.FRONTEND_URL}/auth/callback`;
  const scope = 'profile email';
  const authUrl = `https://accounts.google.com/oauth/authorize?` +
    `client_id=${clientId}&` +
    `redirect_uri=${redirectUri}&` +
    `scope=${scope}&` +
    `response_type=code&` +
    `access_type=offline&` +
    `prompt=consent`;
  
  res.redirect(authUrl);
}));

// @route   GET /api/auth/github
// @desc    GitHub OAuth login
// @access  Public
router.get('/github', asyncHandler(async (req, res) => {
  // In a real implementation, you would use a service like Passport.js or Auth0
  // For now, we'll redirect to a mock callback
  const clientId = process.env.GITHUB_CLIENT_ID;
  const redirectUri = `${process.env.FRONTEND_URL}/auth/callback`;
  const scope = 'user:email';
  const authUrl = `https://github.com/login/oauth/authorize?` +
    `client_id=${clientId}&` +
    `redirect_uri=${redirectUri}&` +
    `scope=${scope}`;
  
  res.redirect(authUrl);
}));

// @route   POST /api/auth/social
// @desc    Handle social authentication callback
// @access  Public
router.post('/social', [
  body('provider')
    .isIn(['google', 'github'])
    .withMessage('Invalid provider'),
  body('code')
    .notEmpty()
    .withMessage('Authorization code is required'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('name')
    .notEmpty()
    .withMessage('Name is required')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const { provider, code, email, name, avatar } = req.body;

  // Check if user already exists
  let user = await User.findByEmail(email);
  
  if (user) {
    // User exists, update social provider info if needed
    if (!user.socialProviders.includes(provider)) {
      user.socialProviders.push(provider);
      await user.save();
    }
  } else {
    // Create new user
    user = new User({
      name,
      email: email.toLowerCase(),
      socialProviders: [provider],
      emailVerified: true, // Social accounts are pre-verified
      avatar: avatar || null,
      // Generate a random password for social users
      password: Math.random().toString(36).substring(2, 15)
    });
    
    await user.save();
    await user.createDefaultFolders();
  }

  // Generate tokens
  const token = generateToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Update login stats
  user.loginCount += 1;
  user.lastLoginAt = new Date();
  await user.save();

  res.json({
    success: true,
    message: 'Social login successful',
    token,
    refreshToken,
    user: user.toPublicJSON()
  });
}));

module.exports = router;
