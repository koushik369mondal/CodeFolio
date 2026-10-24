const express = require('express');
const router = express.Router();
const {
  getCompilerProblems,
  getCompilerProblemById,
  runCode,
  submitSolution,
  getSubmissions,
  saveDraft,
  getPlacementProblems,
  importPlacementSheet,
  updatePlacementProblemStatus,
} = require('../controllers/compiler.controller');
const { protect } = require('../middleware/authMiddleware');

// All compiler endpoints require authentication
router.use(protect);

// Standard compiler problem endpoints
router.get('/problems', getCompilerProblems);
router.get('/problems/:id', getCompilerProblemById);
router.post('/run', runCode);
router.post('/submit', submitSolution);
router.get('/submissions/:problemId', getSubmissions);
router.post('/draft/:problemId', saveDraft);

// Placement Practice endpoints
router.get('/placement/problems', getPlacementProblems);
router.post('/placement/import-csv', importPlacementSheet);
router.patch('/placement/problems/:id/status', updatePlacementProblemStatus);

module.exports = router;

