const mongoose = require('mongoose');
const Problem = require('../models/Problem');
const Attempt = require('../models/Attempt');
const Submission = require('../models/Submission');
const CodeDraft = require('../models/CodeDraft');
const { executeSingleRun, evaluateProblemSubmission } = require('../services/codeExecutionService');
const { CURATED_COMPILER_PROBLEMS } = require('../utils/compilerProblemsSeed');

/**
 * Ensures user has compiler problems initialized.
 */
async function ensureCompilerProblemsForUser(userId) {
  const existingCount = await Problem.countDocuments({ userId, isCompilerReady: true });
  if (existingCount > 0) return;

  const docs = CURATED_COMPILER_PROBLEMS.map((p) => ({
    ...p,
    userId,
    createdAt: new Date(),
  }));

  try {
    await Problem.insertMany(docs, { ordered: false });
  } catch (err) {
    // Ignore duplicate key errors if already present
  }
}

/**
 * @route   GET /api/compiler/problems
 * @desc    Get list of compiler problems with search, difficulty, and topic filters
 * @access  Private
 */
const getCompilerProblems = async (req, res, next) => {
  try {
    await ensureCompilerProblemsForUser(req.user._id);

    const { search, difficulty, topic } = req.query;
    const query = {
      userId: req.user._id,
      isCompilerReady: true,
    };

    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty.toLowerCase())) {
      query.difficulty = difficulty.toLowerCase();
    }

    if (topic && topic.trim()) {
      query.topics = { $regex: new RegExp(topic.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { title: { $regex: new RegExp(escaped, 'i') } },
        { topics: { $regex: new RegExp(escaped, 'i') } },
      ];
    }

    const problems = await Problem.find(query)
      .select('title difficulty topics platform link createdAt starterCode')
      .sort({ difficulty: 1, title: 1 });

    // Attach latest submission status for each problem
    const problemIds = problems.map((p) => p._id);
    const submissions = await Submission.aggregate([
      { $match: { userId: req.user._id, problemId: { $in: problemIds } } },
      { $sort: { submittedAt: -1 } },
      {
        $group: {
          _id: '$problemId',
          latestStatus: { $first: '$status' },
          hasAccepted: {
            $max: {
              $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0],
            },
          },
          submissionCount: { $sum: 1 },
        },
      },
    ]);

    const submissionMap = new Map();
    submissions.forEach((s) => {
      submissionMap.set(s._id.toString(), {
        status: s.hasAccepted ? 'Accepted' : s.latestStatus,
        submissions: s.submissionCount,
      });
    });

    const enriched = problems.map((p) => {
      const subInfo = submissionMap.get(p._id.toString());
      return {
        id: p._id.toString(),
        title: p.title,
        difficulty: p.difficulty,
        topics: p.topics,
        platform: p.platform,
        status: subInfo?.status || 'Todo',
        submissionCount: subInfo?.submissions || 0,
        hasStarterCode: Boolean(p.starterCode?.cpp || p.starterCode?.python),
      };
    });

    res.status(200).json({
      success: true,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/compiler/problems/:id
 * @desc    Get complete problem statement, starter code, and sample testcases
 * @access  Private
 */
const getCompilerProblemById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID format' });
    }

    let problem = await Problem.findOne({ _id: id, userId: req.user._id });

    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    // Mask hidden testcases before returning to user
    const sanitizedTestCases = (problem.testCases || []).map((tc, idx) => ({
      index: idx,
      input: tc.isHidden ? '[Hidden]' : tc.input,
      expectedOutput: tc.isHidden ? '[Hidden]' : tc.expectedOutput,
      isHidden: Boolean(tc.isHidden),
    }));

    // Find any saved draft for this user on this problem
    const drafts = await CodeDraft.find({ userId: req.user._id, problemId: problem._id });
    const draftMap = {};
    drafts.forEach((d) => {
      draftMap[d.language] = d.code;
    });

    // Check last submission status
    const latestSubmission = await Submission.findOne({
      userId: req.user._id,
      problemId: problem._id,
    }).sort({ submittedAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        id: problem._id.toString(),
        title: problem.title,
        difficulty: problem.difficulty,
        topics: problem.topics,
        platform: problem.platform,
        link: problem.link,
        description: problem.description,
        examples: problem.examples || [],
        constraints: problem.constraints || [],
        sampleTestCases: sanitizedTestCases.filter((tc) => !tc.isHidden),
        starterCode: problem.starterCode || {},
        drafts: draftMap,
        latestSubmission: latestSubmission
          ? {
              status: latestSubmission.status,
              language: latestSubmission.language,
              runtime: latestSubmission.runtime,
              memory: latestSubmission.memory,
              submittedAt: latestSubmission.submittedAt,
            }
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/compiler/run
 * @desc    Run code in sandbox against custom input or sample test cases
 * @access  Private
 */
const runCode = async (req, res, next) => {
  try {
    const { code, language, stdin } = req.body;

    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Source code cannot be empty' });
    }

    if (!language || !['cpp', 'java', 'python', 'javascript'].includes(language.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Unsupported language' });
    }

    const result = await executeSingleRun({
      code,
      language: language.toLowerCase(),
      stdin: stdin || '',
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/compiler/submit
 * @desc    Submit solution, execute against all test cases, update DB and spaced repetition
 * @access  Private
 */
const submitSolution = async (req, res, next) => {
  try {
    const { problemId, code, language } = req.body;

    if (!problemId || !mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ success: false, message: 'Valid problem ID is required' });
    }

    if (!code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Source code cannot be empty' });
    }

    if (!language || !['cpp', 'java', 'python', 'javascript'].includes(language.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Unsupported language' });
    }

    const problem = await Problem.findOne({ _id: problemId, userId: req.user._id });
    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found in your catalog' });
    }

    const testCases = problem.testCases || [];

    const evaluation = await evaluateProblemSubmission({
      code,
      language: language.toLowerCase(),
      testCases,
    });

    // Save Submission record
    const submission = await Submission.create({
      userId: req.user._id,
      problemId: problem._id,
      language: language.toLowerCase(),
      code,
      status: evaluation.status,
      runtime: evaluation.runtime,
      memory: evaluation.memory,
      testCasesPassed: evaluation.testCasesPassed,
      totalTestCases: evaluation.totalTestCases,
      errorMessage: evaluation.errorMessage,
      submittedAt: new Date(),
    });

    // Save / update code draft automatically
    await CodeDraft.findOneAndUpdate(
      { userId: req.user._id, problemId: problem._id, language: language.toLowerCase() },
      { code, updatedAt: new Date() },
      { upsert: true, new: true }
    );

    // If Accepted, record a solved attempt and update problem solution
    if (evaluation.status === 'Accepted') {
      await Attempt.create({
        problemId: problem._id,
        userId: req.user._id,
        status: 'solved',
        timeTakenMinutes: Math.max(1, Math.round(evaluation.runtime / 60000)),
        notes: `Accepted solution via CodeFolio Compiler (${language.toUpperCase()})`,
        attemptedAt: new Date(),
      });

      // Update solutionCode on the problem if not already saved
      if (!problem.solutionCode) {
        problem.solutionCode = code;
        problem.solutionLanguage = language.toLowerCase();
        await problem.save();
      }
    } else {
      // Record a struggled attempt
      await Attempt.create({
        problemId: problem._id,
        userId: req.user._id,
        status: 'struggled',
        notes: `Attempted in Compiler: ${evaluation.status} (${evaluation.testCasesPassed}/${evaluation.totalTestCases} passed)`,
        attemptedAt: new Date(),
      });
    }

    res.status(200).json({
      success: true,
      data: {
        submissionId: submission._id.toString(),
        status: evaluation.status,
        testCasesPassed: evaluation.testCasesPassed,
        totalTestCases: evaluation.totalTestCases,
        runtime: evaluation.runtime,
        memory: evaluation.memory,
        errorMessage: evaluation.errorMessage,
        details: evaluation.details,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/compiler/submissions/:problemId
 * @desc    Get submission history for a problem
 * @access  Private
 */
const getSubmissions = async (req, res, next) => {
  try {
    const { problemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID format' });
    }

    const submissions = await Submission.find({
      userId: req.user._id,
      problemId,
    })
      .sort({ submittedAt: -1 })
      .limit(30);

    res.status(200).json({
      success: true,
      data: submissions,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/compiler/draft/:problemId
 * @desc    Save user code draft
 * @access  Private
 */
const saveDraft = async (req, res, next) => {
  try {
    const { problemId } = req.params;
    const { language, code } = req.body;

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID format' });
    }

    if (!language || !['cpp', 'java', 'python', 'javascript'].includes(language.toLowerCase())) {
      return res.status(400).json({ success: false, message: 'Invalid language' });
    }

    const draft = await CodeDraft.findOneAndUpdate(
      { userId: req.user._id, problemId, language: language.toLowerCase() },
      { code: code || '', updatedAt: new Date() },
      { upsert: true, new: true }
    );

    res.status(200).json({
      success: true,
      data: draft,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCompilerProblems,
  getCompilerProblemById,
  runCode,
  submitSolution,
  getSubmissions,
  saveDraft,
};
