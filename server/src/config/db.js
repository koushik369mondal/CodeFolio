const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the connection string from environment variables.
 * Automatically falls back to an in-memory database with pre-populated demo data
 * for local development if MongoDB is not running locally.
 */
const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;

  if (mongoURI) {
    try {
      // Use a responsive timeout: 10s for remote cloud clusters (Atlas) or 2.5s for local daemon
      const isRemote = mongoURI.includes('mongodb+srv') || !mongoURI.includes('localhost');
      const conn = await mongoose.connect(mongoURI, { serverSelectionTimeoutMS: isRemote ? 10000 : 2500 });
      console.log(`✅ [Database]: MongoDB Connected: ${conn.connection.host}`);
      try {
        const { seedPatternLibrary } = require('../utils/seedPatterns');
        const res = await seedPatternLibrary();
        if (!res.skipped) {
          console.log(`✅ [Database]: Seeded ${res.patterns} DSA patterns & ${res.problems} LeetCode problems.`);
        }
      } catch (seedErr) {
        console.warn('⚠️ [Database]: Pattern seeding note:', seedErr.message);
      }
      return;
    } catch (error) {
      console.warn(`⚠️ [Database Warning]: Could not connect to configured MONGO_URI (${error.message}).`);
    }
  }

  // Graceful fallback: start in-memory MongoDB server for seamless zero-config local run
  try {
    console.log('🔄 [Database]: Starting in-memory MongoDB instance for local development...');
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    const memoryUri = mongod.getUri();
    await mongoose.connect(memoryUri);
    console.log(`✅ [Database]: Connected to in-memory MongoDB (${memoryUri})`);

    // Auto-seed realistic demo dataset & pattern library
    try {
      const seed = require('../../scripts/seedDemoData');
      await seed({ disconnect: false });
    } catch (seedErr) {
      console.warn('⚠️ [Database]: Demo seeding note:', seedErr.message);
    }
    try {
      const { seedPatternLibrary } = require('../utils/seedPatterns');
      const res = await seedPatternLibrary();
      if (!res.skipped) {
        console.log(`✅ [Database]: Seeded ${res.patterns} DSA patterns & ${res.problems} LeetCode problems.`);
      }
    } catch (seedErr) {
      console.warn('⚠️ [Database]: Pattern seeding note:', seedErr.message);
    }
  } catch (memErr) {
    console.error(`❌ [Database Error]: Failed to start in-memory database: ${memErr.message}`);
  }
};

module.exports = connectDB;

