const express = require('express');
const router = express.Router();
const {
  getCompilerProblems,
  getCompilerProblemById,
  runCode,
  submitSolution,
  getSubmissions,
  saveDraft,
} = require('../controllers/compiler.controller');
const { protect } = require('../middleware/authMiddleware');

// All compiler endpoints require authentication
router.use(protect);

router.get('/problems', getCompilerProblems);
router.get('/problems/:id', getCompilerProblemById);
router.post('/run', runCode);
router.post('/submit', submitSolution);
router.get('/submissions/:problemId', getSubmissions);
router.post('/draft/:problemId', saveDraft);

module.exports = router;
