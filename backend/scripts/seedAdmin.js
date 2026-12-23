const dotenv = require('dotenv');
const mongoose = require('mongoose');
const User = require('../models/User');

dotenv.config();

async function seedAdmin() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error('MONGO_URI is required in .env');
    process.exit(1);
  }

  const email = process.env.ADMIN_EMAIL || 'admin@accessiblelearning.org';
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD;

  if (!password || password.length < 8) {
    console.error(
      'Please set ADMIN_PASSWORD (at least 8 characters) in your environment before running seedAdmin.'
    );
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    console.log(`Admin user already exists (${existing.email || existing.username}).`);
    await mongoose.disconnect();
    return;
  }

  const admin = new User({
    username,
    email,
    password,
    role: 'admin',
    isApproved: true,
    isActive: true,
  });

  await admin.save();
  console.log(`Admin user created: ${email}`);
  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error('Failed to seed admin:', err);
  process.exit(1);
});
