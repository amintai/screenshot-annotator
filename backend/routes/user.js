const express = require('express');
const { query, validationResult } = require('express-validator');
const User = require('../models/User');
const Screenshot = require('../models/Screenshot');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/user/dashboard
// @desc    Get user dashboard data
// @access  Private
router.get('/dashboard', asyncHandler(async (req, res) => {
  const user = req.user;
  
  // Get recent screenshots
  const recentScreenshots = await Screenshot.findByUser(user._id, { 
    limit: 5, 
    sortBy: 'createdAt', 
    sortOrder: -1 
  });

  // Get quick stats
  const totalScreenshots = await Screenshot.countDocuments({ 
    user: user._id, 
    isArchived: false 
  });
  
  const totalViews = await Screenshot.aggregate([
    { $match: { user: user._id } },
    { $group: { _id: null, total: { $sum: '$views' } } }
  ]);

  const publicScreenshots = await Screenshot.countDocuments({ 
    user: user._id, 
    isPublic: true, 
    isArchived: false 
  });

  // Storage usage breakdown
  const storageStats = await Screenshot.aggregate([
    { $match: { user: user._id } },
    {
      $group: {
        _id: '$folder',
        count: { $sum: 1 },
        size: { $sum: '$metadata.fileSize' }
      }
    },
    { $sort: { size: -1 } }
  ]);

  res.json({
    success: true,
    dashboard: {
      user: user.toPublicJSON(),
      stats: {
        totalScreenshots,
        totalViews: totalViews[0]?.total || 0,
        publicScreenshots,
        storageUsed: user.usage.storageUsed,
        monthlyScreenshots: user.usage.monthlyScreenshots
      },
      recentScreenshots: recentScreenshots.map(s => s.toOwnerJSON()),
      storageBreakdown: storageStats,
      limits: user.hasReachedLimits()
    }
  });
}));

// @route   GET /api/user/activity
// @desc    Get user activity log
// @access  Private
router.get('/activity', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('days').optional().isInt({ min: 1, max: 365 }).withMessage('Days must be between 1 and 365')
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;
  const days = parseInt(req.query.days) || 30;
  const skip = (page - 1) * limit;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  // Get screenshot activity
  const activity = await Screenshot.find({
    user: req.userId,
    createdAt: { $gte: startDate }
  })
  .select('title createdAt metadata.captureType folder views downloads')
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(skip);

  const total = await Screenshot.countDocuments({
    user: req.userId,
    createdAt: { $gte: startDate }
  });

  // Daily activity summary
  const dailyActivity = await Screenshot.aggregate([
    { 
      $match: { 
        user: req.userId,
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        screenshots: { $sum: 1 },
        views: { $sum: '$views' },
        downloads: { $sum: '$downloads' }
      }
    },
    { 
      $sort: { 
        '_id.year': -1, 
        '_id.month': -1, 
        '_id.day': -1 
      } 
    }
  ]);

  res.json({
    success: true,
    activity: {
      screenshots: activity,
      dailySummary: dailyActivity,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @route   GET /api/user/search
// @desc    Search user's screenshots
// @access  Private
router.get('/search', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('folder').optional().isString(),
  query('tags').optional().isString()
], asyncHandler(async (req, res) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new AppError(errors.array()[0].msg, 400, 'VALIDATION_ERROR');
  }

  const query = req.query.q;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const folder = req.query.folder;
  const tagsQuery = req.query.tags;
  const skip = (page - 1) * limit;

  // Parse tags
  const tags = tagsQuery ? tagsQuery.split(',').map(tag => tag.trim()).filter(tag => tag) : undefined;

  // Build search criteria
  const searchCriteria = {
    user: req.userId,
    isArchived: false,
    $or: [
      { title: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { tags: { $in: [new RegExp(query, 'i')] } }
    ]
  };

  if (folder) {
    searchCriteria.folder = folder;
  }

  if (tags && tags.length > 0) {
    searchCriteria.tags = { $in: tags };
  }

  const screenshots = await Screenshot.find(searchCriteria)
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);

  const total = await Screenshot.countDocuments(searchCriteria);

  res.json({
    success: true,
    search: {
      query,
      results: screenshots.map(screenshot => screenshot.toOwnerJSON()),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// @route   GET /api/user/folders/stats
// @desc    Get folder statistics
// @access  Private
router.get('/folders/stats', asyncHandler(async (req, res) => {
  const userId = req.userId;

  const folderStats = await Screenshot.aggregate([
    { $match: { user: userId, isArchived: false } },
    {
      $group: {
        _id: '$folder',
        count: { $sum: 1 },
        totalSize: { $sum: '$metadata.fileSize' },
        totalViews: { $sum: '$views' },
        totalDownloads: { $sum: '$downloads' },
        lastActivity: { $max: '$createdAt' },
        publicCount: {
          $sum: { $cond: ['$isPublic', 1, 0] }
        }
      }
    },
    { $sort: { count: -1 } }
  ]);

  // Get user's configured folders with colors
  const userFolders = req.user.folders.map(folder => ({
    name: folder.name,
    color: folder.color,
    createdAt: folder.createdAt
  }));

  // Merge stats with user folder configuration
  const foldersWithStats = userFolders.map(userFolder => {
    const stats = folderStats.find(stat => stat._id === userFolder.name) || {
      count: 0,
      totalSize: 0,
      totalViews: 0,
      totalDownloads: 0,
      lastActivity: null,
      publicCount: 0
    };

    return {
      ...userFolder,
      ...stats,
      folder: userFolder.name
    };
  });

  // Add any folders that exist in screenshots but not in user configuration
  folderStats.forEach(stat => {
    if (!userFolders.find(f => f.name === stat._id)) {
      foldersWithStats.push({
        name: stat._id,
        folder: stat._id,
        color: '#007cff', // default color
        createdAt: null,
        ...stat
      });
    }
  });

  res.json({
    success: true,
    folders: foldersWithStats
  });
}));

// @route   GET /api/user/tags
// @desc    Get user's most used tags
// @access  Private
router.get('/tags', [
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
], asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 50;

  const tags = await Screenshot.aggregate([
    { $match: { user: req.userId, isArchived: false } },
    { $unwind: '$tags' },
    {
      $group: {
        _id: '$tags',
        count: { $sum: 1 },
        lastUsed: { $max: '$createdAt' }
      }
    },
    { $sort: { count: -1 } },
    { $limit: limit }
  ]);

  res.json({
    success: true,
    tags: tags.map(tag => ({
      name: tag._id,
      count: tag.count,
      lastUsed: tag.lastUsed
    }))
  });
}));

// @route   GET /api/user/usage
// @desc    Get detailed usage information
// @access  Private
router.get('/usage', asyncHandler(async (req, res) => {
  const user = req.user;
  
  // Reset monthly usage if needed
  await user.resetMonthlyUsage();

  const limits = user.hasReachedLimits();
  
  // Get plan limits
  const planLimits = {
    free: { screenshots: 50, storage: 100 * 1024 * 1024 }, // 50 screenshots, 100MB
    pro: { screenshots: 1000, storage: 10 * 1024 * 1024 * 1024 }, // 1000 screenshots, 10GB
    enterprise: { screenshots: Infinity, storage: Infinity }
  };

  const userLimits = planLimits[user.plan];

  res.json({
    success: true,
    usage: {
      current: {
        screenshotsCount: user.usage.screenshotsCount,
        monthlyScreenshots: user.usage.monthlyScreenshots,
        storageUsed: user.usage.storageUsed,
        lastResetDate: user.usage.lastResetDate
      },
      limits: userLimits,
      plan: user.plan,
      reachedLimits: limits,
      percentageUsed: {
        screenshots: userLimits.screenshots === Infinity ? 0 : 
          Math.round((user.usage.monthlyScreenshots / userLimits.screenshots) * 100),
        storage: userLimits.storage === Infinity ? 0 : 
          Math.round((user.usage.storageUsed / userLimits.storage) * 100)
      }
    }
  });
}));

// @route   POST /api/user/export
// @desc    Request data export
// @access  Private
router.post('/export', asyncHandler(async (req, res) => {
  // In a real implementation, this would:
  // 1. Queue a background job to generate the export
  // 2. Email the user when it's ready
  // 3. Provide a download link

  const user = req.user;
  const screenshots = await Screenshot.find({ user: user._id })
    .select('-__v')
    .lean();

  const exportData = {
    user: user.toPublicJSON(),
    screenshots: screenshots.map(screenshot => ({
      ...screenshot,
      user: undefined // Remove user reference for cleaner export
    })),
    exportDate: new Date().toISOString(),
    version: '1.0'
  };

  res.json({
    success: true,
    message: 'Export prepared successfully',
    data: exportData,
    note: 'In production, this would be sent via email as a downloadable file'
  });
}));

module.exports = router;
