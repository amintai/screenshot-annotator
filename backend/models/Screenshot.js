const mongoose = require('mongoose');
const crypto = require('crypto');

const screenshotSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  imageUrl: {
    type: String,
    required: [true, 'Image URL is required']
  },
  thumbnailUrl: {
    type: String,
    required: [true, 'Thumbnail URL is required']
  },
  cloudinaryPublicId: {
    type: String,
    required: true
  },
  shareId: {
    type: String,
    unique: true,
    index: true
  },
  shareUrl: {
    type: String,
    required: true
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  folder: {
    type: String,
    default: 'default',
    trim: true
  },
  annotations: [{
    type: {
      type: String,
      enum: ['arrow', 'text', 'rectangle', 'blur', 'pixelate', 'circle', 'highlight'],
      required: true
    },
    coordinates: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
      width: Number,
      height: Number,
      endX: Number,
      endY: Number
    },
    text: String, // for text annotations
    color: {
      type: String,
      default: '#ff0000'
    },
    strokeWidth: {
      type: Number,
      default: 2
    },
    fontSize: {
      type: Number,
      default: 14
    },
    opacity: {
      type: Number,
      default: 1,
      min: 0,
      max: 1
    }
  }],
  metadata: {
    originalDimensions: {
      width: Number,
      height: Number
    },
    fileSize: {
      type: Number,
      required: true
    },
    format: {
      type: String,
      default: 'png'
    },
    userAgent: String,
    source: {
      url: String,
      domain: String,
      title: String
    },
    captureType: {
      type: String,
      enum: ['visible', 'selection', 'fullpage'],
      default: 'visible'
    }
  },
  views: {
    type: Number,
    default: 0
  },
  downloads: {
    type: Number,
    default: 0
  },
  isArchived: {
    type: Boolean,
    default: false
  },
  archivedAt: Date,
  expiresAt: {
    type: Date,
    default: null // null means never expires
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
screenshotSchema.index({ user: 1, createdAt: -1 });
screenshotSchema.index({ shareId: 1 });
screenshotSchema.index({ tags: 1 });
screenshotSchema.index({ folder: 1 });
screenshotSchema.index({ isPublic: 1 });
screenshotSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Pre-save middleware to generate shareId
screenshotSchema.pre('save', function(next) {
  if (!this.shareId) {
    this.shareId = crypto.randomBytes(16).toString('hex');
    this.shareUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/s/${this.shareId}`;
  }
  next();
});

// Virtual for formatted file size
screenshotSchema.virtual('formattedFileSize').get(function() {
  const bytes = this.metadata.fileSize;
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = 2;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];

  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
});

// Virtual for age
screenshotSchema.virtual('age').get(function() {
  const now = new Date();
  const created = new Date(this.createdAt);
  const diffTime = Math.abs(now - created);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  
  return `${Math.floor(diffDays / 365)} years ago`;
});

// Method to increment views
screenshotSchema.methods.incrementViews = function() {
  this.views += 1;
  return this.save();
};

// Method to increment downloads
screenshotSchema.methods.incrementDownloads = function() {
  this.downloads += 1;
  return this.save();
};

// Method to archive screenshot
screenshotSchema.methods.archive = function() {
  this.isArchived = true;
  this.archivedAt = new Date();
  return this.save();
};

// Method to restore from archive
screenshotSchema.methods.restore = function() {
  this.isArchived = false;
  this.archivedAt = undefined;
  return this.save();
};

// Method to set expiration
screenshotSchema.methods.setExpiration = function(days) {
  const expirationDate = new Date();
  expirationDate.setDate(expirationDate.getDate() + days);
  this.expiresAt = expirationDate;
  return this.save();
};

// Method to remove expiration
screenshotSchema.methods.removeExpiration = function() {
  this.expiresAt = null;
  return this.save();
};

// Method to add annotation
screenshotSchema.methods.addAnnotation = function(annotation) {
  this.annotations.push(annotation);
  return this.save();
};

// Method to remove annotation
screenshotSchema.methods.removeAnnotation = function(annotationId) {
  this.annotations = this.annotations.filter(
    annotation => annotation._id.toString() !== annotationId
  );
  return this.save();
};

// Method to update annotation
screenshotSchema.methods.updateAnnotation = function(annotationId, updates) {
  const annotation = this.annotations.id(annotationId);
  if (annotation) {
    Object.assign(annotation, updates);
    return this.save();
  }
  throw new Error('Annotation not found');
};

// Static method to find public screenshots
screenshotSchema.statics.findPublic = function(options = {}) {
  const { limit = 20, skip = 0, tags, folder } = options;
  
  let query = { isPublic: true, isArchived: false };
  
  if (tags && tags.length > 0) {
    query.tags = { $in: tags };
  }
  
  if (folder) {
    query.folder = folder;
  }
  
  return this.find(query)
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

// Static method to find by user with filters
screenshotSchema.statics.findByUser = function(userId, options = {}) {
  const { 
    limit = 20, 
    skip = 0, 
    tags, 
    folder, 
    includeArchived = false,
    sortBy = 'createdAt',
    sortOrder = -1 
  } = options;
  
  let query = { user: userId };
  
  if (!includeArchived) {
    query.isArchived = false;
  }
  
  if (tags && tags.length > 0) {
    query.tags = { $in: tags };
  }
  
  if (folder) {
    query.folder = folder;
  }
  
  const sort = {};
  sort[sortBy] = sortOrder;
  
  return this.find(query)
    .sort(sort)
    .limit(limit)
    .skip(skip);
};

// Instance method to generate public JSON
screenshotSchema.methods.toPublicJSON = function() {
  return {
    id: this._id,
    title: this.title,
    description: this.description,
    imageUrl: this.imageUrl,
    thumbnailUrl: this.thumbnailUrl,
    shareUrl: this.shareUrl,
    tags: this.tags,
    folder: this.folder,
    views: this.views,
    createdAt: this.createdAt,
    age: this.age,
    formattedFileSize: this.formattedFileSize,
    metadata: {
      originalDimensions: this.metadata.originalDimensions,
      format: this.metadata.format,
      captureType: this.metadata.captureType
    }
  };
};

// Instance method to generate owner JSON (includes private data)
screenshotSchema.methods.toOwnerJSON = function() {
  return {
    ...this.toPublicJSON(),
    isPublic: this.isPublic,
    annotations: this.annotations,
    downloads: this.downloads,
    isArchived: this.isArchived,
    archivedAt: this.archivedAt,
    expiresAt: this.expiresAt,
    metadata: this.metadata
  };
};

module.exports = mongoose.model('Screenshot', screenshotSchema);
