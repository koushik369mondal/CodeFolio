const express = require('express');
const router = express.Router();
const {
  getPatterns,
  getPatternStats,
  getPatternBySlug,
  savePatternNotes,
  updateProblemProgress,
  getDailyTracker,
  updateDailyTracker,
  getDailyPractice,
} = require('../controllers/pattern.controller');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

// Static sub-routes MUST come before /:slug
router.get('/', getPatterns);
router.get('/stats', getPatternStats);
router.get('/tracker', getDailyTracker);
router.patch('/tracker/:phase/:dayNumber', updateDailyTracker);
router.get('/daily-practice', getDailyPractice);
router.patch('/problems/:problemId/progress', updateProblemProgress);

// Dynamic pattern detail routes
router.get('/:slug', getPatternBySlug);
router.put('/:slug/notes', savePatternNotes);

module.exports = router;
