const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { createRateLimiter } = require('../middleware/rateLimiter');
const { getLeaderboard, getPublicProfile } = require('../controllers/leaderboard.controller');

const leaderboardLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many leaderboard requests. Please slow down.',
});

router.use(protect, leaderboardLimiter);

router.get('/', getLeaderboard);
router.get('/users/:userId', getPublicProfile);

module.exports = router;
