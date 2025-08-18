const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        message: 'Access token required',
        code: 'NO_TOKEN' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user and make sure they still exist
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ 
        message: 'User no longer exists',
        code: 'USER_NOT_FOUND' 
      });
    }

    if (!user.isActive) {
      return res.status(401).json({ 
        message: 'User account is deactivated',
        code: 'USER_DEACTIVATED' 
      });
    }

    // Add user to request object
    req.user = user;
    req.userId = user._id;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid token',
        code: 'INVALID_TOKEN' 
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Token expired',
        code: 'TOKEN_EXPIRED' 
      });
    }

    console.error('Authentication error:', error);
    res.status(500).json({ 
      message: 'Authentication failed',
      code: 'AUTH_ERROR' 
    });
  }
};

// Middleware to optionally authenticate token (for public routes that can benefit from user context)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId);
      
      if (user && user.isActive) {
        req.user = user;
        req.userId = user._id;
      }
    }
    
    next();
  } catch (error) {
    // Silently fail for optional auth - just proceed without user context
    next();
  }
};

// Middleware to check if user has required plan
const requirePlan = (requiredPlan) => {
  const planHierarchy = {
    'free': 0,
    'pro': 1,
    'enterprise': 2
  };

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required',
        code: 'NO_AUTH' 
      });
    }

    const userPlanLevel = planHierarchy[req.user.plan] || 0;
    const requiredPlanLevel = planHierarchy[requiredPlan] || 0;

    if (userPlanLevel < requiredPlanLevel) {
      return res.status(403).json({ 
        message: `${requiredPlan} plan required`,
        code: 'PLAN_REQUIRED',
        requiredPlan,
        currentPlan: req.user.plan
      });
    }

    next();
  };
};

// Middleware to check usage limits
const checkUsageLimits = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ 
        message: 'Authentication required',
        code: 'NO_AUTH' 
      });
    }

    // Reset monthly usage if needed
    await req.user.resetMonthlyUsage();

    const limits = req.user.hasReachedLimits();
    
    if (limits.screenshots) {
      return res.status(429).json({ 
        message: 'Monthly screenshot limit reached',
        code: 'SCREENSHOT_LIMIT_REACHED',
        limits: {
          plan: req.user.plan,
          monthlyScreenshots: req.user.usage.monthlyScreenshots
        }
      });
    }

    if (limits.storage) {
      return res.status(429).json({ 
        message: 'Storage limit reached',
        code: 'STORAGE_LIMIT_REACHED',
        limits: {
          plan: req.user.plan,
          storageUsed: req.user.usage.storageUsed
        }
      });
    }

    next();
  } catch (error) {
    console.error('Usage limit check error:', error);
    res.status(500).json({ 
      message: 'Failed to check usage limits',
      code: 'USAGE_CHECK_ERROR' 
    });
  }
};

// Middleware to verify ownership of a resource
const verifyOwnership = (resourceModel, paramName = 'id') => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[paramName];
      const Model = require(`../models/${resourceModel}`);
      
      const resource = await Model.findById(resourceId);
      
      if (!resource) {
        return res.status(404).json({ 
          message: `${resourceModel} not found`,
          code: 'RESOURCE_NOT_FOUND' 
        });
      }

      // Check if user owns the resource
      if (resource.user.toString() !== req.userId.toString()) {
        return res.status(403).json({ 
          message: 'Access denied',
          code: 'ACCESS_DENIED' 
        });
      }

      req.resource = resource;
      next();
    } catch (error) {
      console.error('Ownership verification error:', error);
      res.status(500).json({ 
        message: 'Failed to verify ownership',
        code: 'OWNERSHIP_CHECK_ERROR' 
      });
    }
  };
};

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Generate refresh token (longer expiry)
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// Verify refresh token
const verifyRefreshToken = (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }
    return decoded;
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

module.exports = {
  authenticateToken,
  optionalAuth,
  requirePlan,
  checkUsageLimits,
  verifyOwnership,
  generateToken,
  generateRefreshToken,
  verifyRefreshToken
};
