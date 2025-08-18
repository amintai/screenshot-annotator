const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const screenshotRoutes = require('./routes/screenshots');
const userRoutes = require('./routes/user');
const publicRoutes = require("./routes/public"); 

// Import middleware
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { authenticateToken } = require('./middleware/auth');

// Import config
const { connectDB } = require('./config/database');
const { configureCloudinary } = require('./config/cloudinary');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to database
connectDB();

// Configure Cloudinary
configureCloudinary();

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply rate limiting to all requests
app.use(limiter);

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false
}));

// Compression middleware
app.use(compression());

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = process.env.CORS_ORIGINS ? 
      process.env.CORS_ORIGINS.split(',') : 
      ['chrome-extension://', 'http://localhost:3000'];
    
    // Check if origin starts with any allowed pattern
    const isAllowed = allowedOrigins.some(allowedOrigin => 
      origin.startsWith(allowedOrigin.trim())
    );
    
    if (isAllowed) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/screenshots', screenshotRoutes);
app.use('/api/user', authenticateToken, userRoutes);
app.use("/", publicRoutes);

// Public screenshot sharing route (no auth required)
app.get('/s/:shareId', async (req, res) => {
  try {
    const Screenshot = require('./models/Screenshot');
    const screenshot = await Screenshot.findOne({ 
      shareId: req.params.shareId,
      isPublic: true 
    }).populate('user', 'name');

    if (!screenshot) {
      return res.status(404).json({ message: 'Screenshot not found' });
    }

    // Increment view count
    screenshot.views += 1;
    await screenshot.save();

    res.json({
      id: screenshot._id,
      title: screenshot.title,
      imageUrl: screenshot.imageUrl,
      thumbnailUrl: screenshot.thumbnailUrl,
      createdAt: screenshot.createdAt,
      views: screenshot.views,
      user: screenshot.user.name,
      tags: screenshot.tags
    });
  } catch (error) {
    console.error('Share route error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});


// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handling middleware (must be last)
app.use(errorHandler);
app.use(notFound);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await mongoose.connection.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await mongoose.connection.close();
  process.exit(0);
});

// Start server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/health`);
    console.log(`📋 Dashboard: http://localhost:${PORT}/dashboard`);
    console.log(`❓ Help: http://localhost:${PORT}/help`);
  });
}

module.exports = app;
