const path = require('path');
const dotenv = require('dotenv');

// Explicitly load server/.env regardless of where the command was executed
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const app = require('./app');
const connectDB = require('./config/db');
const { startPlatformSyncScheduler } = require('./services/platformSyncScheduler');
const { performPlatformSync } = require('./controllers/sync.controller');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas
connectDB().then(() => {
  startPlatformSyncScheduler(performPlatformSync);
});

// Start HTTP server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 [Server]: CodeFolio API running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`❌ [Unhandled Rejection]: ${err.message}`);
});
