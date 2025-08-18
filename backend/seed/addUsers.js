require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./../models/User');
const Screenshot = require('./../models/Screenshot');
const bcrypt = require('bcryptjs'); // ✅ For password hashing

const seed = async () => {
  try {
    await mongoose.connect('mongodb://localhost:27017/screenshot-annotator', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("📦 Connected to MongoDB for seeding...");

    // Clear existing data
    await User.deleteMany();
    await Screenshot.deleteMany();

    // Hash password before saving
    const hashedPassword = await bcrypt.hash("password123", 10);

    // Create user
    const user = await User.create({
      name: "John Doe",
      email: "john@example.com",
      password: hashedPassword, // ✅ properly hashed
      plan: "pro",
      emailVerified: true,
    });

    console.log("👤 User created:", user.email);

    // Create screenshots for that user
    const screenshots = await Screenshot.insertMany([
      {
        user: user._id,
        title: "Landing Page Screenshot",
        description: "Homepage of example.com",
        imageUrl: "https://via.placeholder.com/800x600.png?text=Landing+Page",
        thumbnailUrl: "https://via.placeholder.com/300x200.png?text=Landing+Thumb",
        cloudinaryPublicId: "sample1",
        shareUrl: "http://localhost:3000/s/share123",
        metadata: {
          fileSize: 102400,
          format: "png",
          originalDimensions: { width: 800, height: 600 },
          source: { url: "https://example.com", domain: "example.com", title: "Example Website" },
          captureType: "fullpage",
        },
        tags: ["homepage", "example"],
      },
      {
        user: user._id,
        title: "Dashboard Screenshot",
        description: "Private dashboard view",
        imageUrl: "https://via.placeholder.com/1024x768.png?text=Dashboard",
        thumbnailUrl: "https://via.placeholder.com/300x200.png?text=Dashboard+Thumb",
        cloudinaryPublicId: "sample2",
        shareUrl: "http://localhost:3000/s/share456",
        metadata: {
          fileSize: 204800,
          format: "png",
          originalDimensions: { width: 1024, height: 768 },
          source: { url: "https://dashboard.example.com", domain: "example.com", title: "Dashboard" },
          captureType: "visible",
        },
        tags: ["dashboard", "internal"],
      }
    ]);
mongoose.connect
    console.log(`🖼️ ${screenshots.length} screenshots created for ${user.email}`);

    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding data:", err);
    process.exit(1);
  }
};

seed();
