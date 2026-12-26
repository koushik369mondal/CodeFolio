const express = require('express');
const router = express.Router();
const {
  getDiscoveryStatus,
  completeOnboarding,
  getSyncStatus,
  getCombinedStats,
  connectPlatform,
  disconnectPlatform,
  syncPlatform,
  syncAllPlatforms,
  batchImportProblems,
} = require('../controllers/sync.controller');
const { protect } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');

const syncLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many platform synchronization requests. Please wait a few minutes and try again.',
});

router.use(protect);

router.get('/discovery', getDiscoveryStatus);
router.post('/onboarding/complete', completeOnboarding);
router.get('/status', getSyncStatus);
router.get('/combined-stats', getCombinedStats);
router.post('/connect', syncLimiter, connectPlatform);
router.post('/disconnect', disconnectPlatform);
router.post('/all', syncLimiter, syncAllPlatforms);
router.post('/batch-import', syncLimiter, batchImportProblems);
router.post('/:platform', syncLimiter, syncPlatform);

module.exports = router;
