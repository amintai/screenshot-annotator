const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please provide a valid email'],
    index: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false // Don't include password in queries by default
  },
  avatar: {
    type: String,
    default: null
  },
  socialProviders: [{
    type: String,
    enum: ['google', 'github', 'facebook', 'twitter']
  }],
  plan: {
    type: String,
    enum: ['free', 'pro', 'enterprise'],
    default: 'free'
  },
  subscription: {
    stripeCustomerId: String,
    stripeSubscriptionId: String,
    status: {
      type: String,
      enum: ['active', 'canceled', 'past_due', 'unpaid'],
      default: 'active'
    },
    currentPeriodEnd: Date
  },
  usage: {
    screenshotsCount: {
      type: Number,
      default: 0
    },
    storageUsed: {
      type: Number,
      default: 0 // in bytes
    },
    monthlyScreenshots: {
      type: Number,
      default: 0
    },
    lastResetDate: {
      type: Date,
      default: Date.now
    }
  },
  preferences: {
    defaultFolder: {
      type: String,
      default: 'default'
    },
    autoUpload: {
      type: Boolean,
      default: true
    },
    copyToClipboard: {
      type: Boolean,
      default: true
    },
    notifications: {
      email: {
        type: Boolean,
        default: true
      },
      browser: {
        type: Boolean,
        default: true
      }
    }
  },
  folders: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    color: {
      type: String,
      default: '#007cff'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLoginAt: Date,
  loginCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ 'usage.monthlyScreenshots': 1 });

// Virtual for user's screenshots
userSchema.virtual('screenshots', {
  ref: 'Screenshot',
  localField: '_id',
  foreignField: 'user'
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();

  try {
    // Hash the password with cost of 12
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to increment usage
userSchema.methods.incrementUsage = async function(fileSize = 0) {
  this.usage.screenshotsCount += 1;
  this.usage.storageUsed += fileSize;
  this.usage.monthlyScreenshots += 1;
  return this.save();
};

// Method to check if user has reached limits
userSchema.methods.hasReachedLimits = function() {
  const limits = {
    free: { screenshots: 50, storage: 100 * 1024 * 1024 }, // 50 screenshots, 100MB
    pro: { screenshots: 1000, storage: 10 * 1024 * 1024 * 1024 }, // 1000 screenshots, 10GB
    enterprise: { screenshots: Infinity, storage: Infinity }
  };

  const userLimits = limits[this.plan];
  
  return {
    screenshots: this.usage.monthlyScreenshots >= userLimits.screenshots,
    storage: this.usage.storageUsed >= userLimits.storage
  };
};

// Method to reset monthly usage (to be called by cron job)
userSchema.methods.resetMonthlyUsage = function() {
  const now = new Date();
  const lastReset = new Date(this.usage.lastResetDate);
  
  // Check if a month has passed
  if (now.getMonth() !== lastReset.getMonth() || now.getFullYear() !== lastReset.getFullYear()) {
    this.usage.monthlyScreenshots = 0;
    this.usage.lastResetDate = now;
    return this.save();
  }
  
  return Promise.resolve(this);
};

// Method to create default folders
userSchema.methods.createDefaultFolders = function() {
  if (this.folders.length === 0) {
    this.folders = [
      { name: 'Default', color: '#007cff' },
      { name: 'Work', color: '#28a745' },
      { name: 'Personal', color: '#ffc107' }
    ];
    return this.save();
  }
  return Promise.resolve(this);
};

// Static method to find user by email
userSchema.statics.findByEmail = function(email) {
  return this.findOne({ email: email.toLowerCase() });
};

// Instance method to generate public profile
userSchema.methods.toPublicJSON = function() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    avatar: this.avatar,
    plan: this.plan,
    createdAt: this.createdAt,
    usage: {
      screenshotsCount: this.usage.screenshotsCount,
      monthlyScreenshots: this.usage.monthlyScreenshots
    },
    folders: this.folders
  };
};

module.exports = mongoose.model('User', userSchema);
