const express = require('express');
const multer = require('multer');
const { body, query, validationResult } = require('express-validator');
const Screenshot = require('../models/Screenshot');
const User = require('../models/User');
const { authenticateToken, checkUsageLimits, verifyOwnership, optionalAuth } = require('../middleware/auth');
const { uploadToCloudinary, deleteFromCloudinary, generateThumbnail } = require('../config/cloudinary');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new AppError('Only image files are allowed', 400, 'INVALID_FILE_TYPE'), false);
    }
  }
});

// @route   POST /api/upload
// @desc    Upload a new screenshot
// @access  Private
router.post('/upload', [
  authenticateToken,
  checkUsageLimits,
  upload.single('screenshot'),
  body('metadata')
    .optional()
    .isJSON()
    .withMessage('Metadata must be valid JSON')
], asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Screenshot file is required', 400, 'NO_FILE');
  }

  // Parse metadata
  let metadata = {};
  if (req.body.metadata) {
    try {
      metadata = JSON.parse(req.body.metadata);
    } catch (error) {
      throw new AppError('Invalid metadata JSON', 400, 'INVALID_METADATA');
    }
  }

  const {
    title = `Screenshot ${new Date().toLocaleString()}`,
    description = '',
    tags = [],
    folder = 'default',
    isPublic = true,
    annotations = []
  } = metadata;

  try {
    // Upload to Cloudinary
    const uploadResult = await uploadToCloudinary(req.file.buffer, {
      public_id: `${req.userId}_${Date.now()}`,
      tags: ['screenshot', 'user-upload']
    });

    // Generate thumbnail
    const thumbnailUrl = await generateThumbnail(uploadResult.public_id);

    // Create screenshot document
    const screenshot = new Screenshot({
      user: req.userId,
      title: title.trim(),
      description: description.trim(),
      imageUrl: uploadResult.secure_url,
      thumbnailUrl,
      cloudinaryPublicId: uploadResult.public_id,
      isPublic,
      tags: Array.isArray(tags) ? tags.filter(tag => tag.trim()) : [],
      folder: folder.trim(),
      annotations: Array.isArray(annotations) ? annotations : [],
      metadata: {
        originalDimensions: {
          width: uploadResult.width,
          height: uploadResult.height
        },
        fileSize: req.file.size,
        format: uploadResult.format,
        userAgent: req.get('User-Agent'),
        source: {
          url: metadata.sourceUrl,
          domain: metadata.sourceDomain,
          title: metadata.sourceTitle
        },
        captureType: metadata.captureType || 'visible'
      }
    });

    await screenshot.save();

    // Update user usage
    await req.user.incrementUsage(req.file.size);

    res.status(201).json({
      success: true,
      message: 'Screenshot uploaded successfully',
      screenshot: screenshot.toOwnerJSON(),
      shareUrl: screenshot.shareUrl,
      id: screenshot._id
    });

  } catch (error) {
    // If Cloudinary upload failed, clean up
    if (error.public_id) {
      try {
        await deleteFromCloudinary(error.public_id);
      } catch (cleanupError) {
        console.error('Failed to cleanup failed upload:', cleanupError);
      }
    }
    throw error;
  }
}));

// @route   GET /api/screenshots
// @desc    Get user's screenshots
// @access  Private
router.get('/', [
  authenticateToken,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('folder').optional().isString().trim(),
  query('tags').optional().isString(),
  query('sort').optional().isIn(['createdAt', 'views', 'title']).withMessage('Invalid sort field'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('Order must be asc or desc'),
  query('includeArchived').optional().isBoolean()
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const folder = req.query.folder;
  const tagsQuery = req.query.tags;
  const sortBy = req.query.sort || 'createdAt';
  const sortOrder = req.query.order === 'asc' ? 1 : -1;
  const includeArchived = req.query.includeArchived === 'true';

  // Parse tags
  const tags = tagsQuery ? tagsQuery.split(',').map(tag => tag.trim()).filter(tag => tag) : undefined;

  const options = {
    limit,
    skip,
    tags,
    folder,
    includeArchived,
    sortBy,
    sortOrder
  };

  const screenshots = await Screenshot.findByUser(req.userId, options);
  const total = await Screenshot.countDocuments({
    user: req.userId,
    ...(folder && { folder }),
    ...(tags && { tags: { $in: tags } }),
    ...(!includeArchived && { isArchived: false })
  });

  res.json({
    success: true,
    screenshots: screenshots.map(screenshot => screenshot.toOwnerJSON()),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

// @route   GET /api/screenshots/public
// @desc    Get public screenshots
// @access  Public (with optional auth)
router.get('/public', [
  optionalAuth,
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('tags').optional().isString()
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;
  const tagsQuery = req.query.tags;

  // Parse tags
  const tags = tagsQuery ? tagsQuery.split(',').map(tag => tag.trim()).filter(tag => tag) : undefined;

  const options = { limit, skip, tags };
  const screenshots = await Screenshot.findPublic(options);

  const total = await Screenshot.countDocuments({
    isPublic: true,
    isArchived: false,
    ...(tags && { tags: { $in: tags } })
  });

  res.json({
    success: true,
    screenshots: screenshots.map(screenshot => screenshot.toPublicJSON()),
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit)
    }
  });
}));

// @route   GET /api/screenshots/:id
// @desc    Get a specific screenshot
// @access  Private (owner) or Public (if public screenshot)
router.get('/:id', optionalAuth, asyncHandler(async (req, res) => {
  const screenshot = await Screenshot.findById(req.params.id).populate('user', 'name avatar');
  
  if (!screenshot) {
    throw new AppError('Screenshot not found', 404, 'SCREENSHOT_NOT_FOUND');
  }

  // Check access permissions
  const isOwner = req.user && screenshot.user._id.toString() === req.user._id.toString();
  const isPublic = screenshot.isPublic && !screenshot.isArchived;

  if (!isOwner && !isPublic) {
    throw new AppError('Access denied', 403, 'ACCESS_DENIED');
  }

  // Increment views for non-owners
  if (!isOwner) {
    await screenshot.incrementViews();
  }

  res.json({
    success: true,
    screenshot: isOwner ? screenshot.toOwnerJSON() : screenshot.toPublicJSON()
  });
}));

// @route   PUT /api/screenshots/:id
// @desc    Update a screenshot
// @access  Private (owner only)
router.put('/:id', [
  authenticateToken,
  verifyOwnership('Screenshot', 'id'),
  body('title').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Title must be between 1 and 200 characters'),
  body('description').optional().trim().isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('folder').optional().isString().trim(),
  body('isPublic').optional().isBoolean(),
  body('annotations').optional().isArray().withMessage('Annotations must be an array')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const screenshot = req.resource;
  const { title, description, tags, folder, isPublic, annotations } = req.body;

  // Update fields if provided
  if (title !== undefined) screenshot.title = title.trim();
  if (description !== undefined) screenshot.description = description.trim();
  if (tags !== undefined) screenshot.tags = tags.filter(tag => tag && tag.trim()).map(tag => tag.trim().toLowerCase());
  if (folder !== undefined) screenshot.folder = folder.trim();
  if (isPublic !== undefined) screenshot.isPublic = isPublic;
  if (annotations !== undefined) screenshot.annotations = annotations;

  await screenshot.save();

  res.json({
    success: true,
    message: 'Screenshot updated successfully',
    screenshot: screenshot.toOwnerJSON()
  });
}));

// @route   DELETE /api/screenshots/:id
// @desc    Delete a screenshot
// @access  Private (owner only)
router.delete('/:id', [
  authenticateToken,
  verifyOwnership('Screenshot', 'id')
], asyncHandler(async (req, res) => {
  const screenshot = req.resource;

  try {
    // Delete from Cloudinary
    await deleteFromCloudinary(screenshot.cloudinaryPublicId);
  } catch (error) {
    console.error('Failed to delete from Cloudinary:', error);
    // Continue with database deletion even if Cloudinary deletion fails
  }

  // Delete from database
  await Screenshot.findByIdAndDelete(screenshot._id);

  // Update user usage (subtract file size)
  req.user.usage.screenshotsCount = Math.max(0, req.user.usage.screenshotsCount - 1);
  req.user.usage.storageUsed = Math.max(0, req.user.usage.storageUsed - screenshot.metadata.fileSize);
  await req.user.save();

  res.json({
    success: true,
    message: 'Screenshot deleted successfully'
  });
}));

// @route   POST /api/screenshots/:id/archive
// @desc    Archive a screenshot
// @access  Private (owner only)
router.post('/:id/archive', [
  authenticateToken,
  verifyOwnership('Screenshot', 'id')
], asyncHandler(async (req, res) => {
  const screenshot = req.resource;
  
  await screenshot.archive();

  res.json({
    success: true,
    message: 'Screenshot archived successfully',
    screenshot: screenshot.toOwnerJSON()
  });
}));

// @route   POST /api/screenshots/:id/restore
// @desc    Restore a screenshot from archive
// @access  Private (owner only)
router.post('/:id/restore', [
  authenticateToken,
  verifyOwnership('Screenshot', 'id')
], asyncHandler(async (req, res) => {
  const screenshot = req.resource;
  
  await screenshot.restore();

  res.json({
    success: true,
    message: 'Screenshot restored successfully',
    screenshot: screenshot.toOwnerJSON()
  });
}));

// @route   POST /api/screenshots/:id/download
// @desc    Track download of a screenshot
// @access  Public
router.post('/:id/download', optionalAuth, asyncHandler(async (req, res) => {
  const screenshot = await Screenshot.findById(req.params.id);
  
  if (!screenshot) {
    throw new AppError('Screenshot not found', 404, 'SCREENSHOT_NOT_FOUND');
  }

  // Check if screenshot is accessible
  const isOwner = req.user && screenshot.user.toString() === req.user._id.toString();
  const isPublic = screenshot.isPublic && !screenshot.isArchived;

  if (!isOwner && !isPublic) {
    throw new AppError('Access denied', 403, 'ACCESS_DENIED');
  }

  // Increment download count for non-owners
  if (!isOwner) {
    await screenshot.incrementDownloads();
  }

  res.json({
    success: true,
    downloadUrl: screenshot.imageUrl,
    filename: `${screenshot.title.replace(/[^a-z0-9]/gi, '_')}.${screenshot.metadata.format}`
  });
}));

// @route   GET /api/screenshots/stats/summary
// @desc    Get user's screenshot statistics
// @access  Private
router.get('/stats/summary', authenticateToken, asyncHandler(async (req, res) => {
  const userId = req.userId;

  const stats = await Screenshot.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        totalScreenshots: { $sum: 1 },
        totalViews: { $sum: '$views' },
        totalDownloads: { $sum: '$downloads' },
        archivedCount: {
          $sum: { $cond: ['$isArchived', 1, 0] }
        },
        publicCount: {
          $sum: { $cond: [{ $and: ['$isPublic', { $not: '$isArchived' }] }, 1, 0] }
        }
      }
    }
  ]);

  const summary = stats[0] || {
    totalScreenshots: 0,
    totalViews: 0,
    totalDownloads: 0,
    archivedCount: 0,
    publicCount: 0
  };

  // Get folder distribution
  const folderStats = await Screenshot.aggregate([
    { $match: { user: userId, isArchived: false } },
    { $group: { _id: '$folder', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  // Get recent activity (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const recentActivity = await Screenshot.aggregate([
    { 
      $match: { 
        user: userId, 
        createdAt: { $gte: thirtyDaysAgo }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
  ]);

  res.json({
    success: true,
    stats: {
      ...summary,
      folderDistribution: folderStats,
      recentActivity,
      user: {
        plan: req.user.plan,
        usage: req.user.usage
      }
    }
  });
}));

module.exports = router;
