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
        companyTags: problem.companyTags || [],
        articleUrl: problem.articleUrl || '',
        videoUrl: problem.videoUrl || '',
        status: problem.status || 'Not Attempted',
        chapter: problem.chapter || '',
        pattern: problem.pattern || '',
        sequence: problem.sequence || 0,
        isPlacementSheet: Boolean(problem.isPlacementSheet),
        bookmarked: Boolean(problem.bookmarked),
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
      }
      problem.status = 'Solved';
      await problem.save();
    } else {
      // Record a struggled attempt
      await Attempt.create({
        problemId: problem._id,
        userId: req.user._id,
        status: 'struggled',
        notes: `Attempted in Compiler: ${evaluation.status} (${evaluation.testCasesPassed}/${evaluation.totalTestCases} passed)`,
        attemptedAt: new Date(),
      });

      if (problem.isPlacementSheet && problem.status === 'Not Attempted') {
        problem.status = 'In Progress';
        await problem.save();
      }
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

/**
 * Ensures placement practice problems are seeded for user
 */
const fs = require('fs');
const path = require('path');
const {
  importPlacementCSV,
  fetchGoogleSheetCSV,
  DEFAULT_SHEET_URL,
} = require('../services/placementImportService');

async function ensurePlacementProblemsForUser(userId) {
  const existingCount = await Problem.countDocuments({ userId, isPlacementSheet: true });
  if (existingCount > 0) return existingCount;

  const csvPath = path.join(__dirname, '../data/prime150_dsa_sheet.csv');
  let csvContent = '';
  if (fs.existsSync(csvPath)) {
    csvContent = fs.readFileSync(csvPath, 'utf-8');
  } else {
    try {
      csvContent = await fetchGoogleSheetCSV();
    } catch {
      // ignore network errors if offline
    }
  }

  if (csvContent) {
    await importPlacementCSV({ userId, csvContent, overwriteStatus: false });
  }

  return await Problem.countDocuments({ userId, isPlacementSheet: true });
}

/**
 * @route   GET /api/compiler/placement/problems
 * @desc    Get placement practice problems with comprehensive filters and progress summary
 * @access  Private
 */
const getPlacementProblems = async (req, res, next) => {
  try {
    await ensurePlacementProblemsForUser(req.user._id);

    const { search, difficulty, company, chapter, pattern, status, bookmarked } = req.query;

    const filter = {
      userId: req.user._id,
      isPlacementSheet: true,
    };

    if (difficulty && ['easy', 'medium', 'hard'].includes(difficulty.toLowerCase())) {
      filter.difficulty = difficulty.toLowerCase();
    }

    if (company && company.trim()) {
      filter.companyTags = { $regex: new RegExp(company.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    if (chapter && chapter.trim()) {
      filter.chapter = { $regex: new RegExp(chapter.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    if (pattern && pattern.trim()) {
      filter.pattern = { $regex: new RegExp(pattern.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    }

    if (status && status.trim()) {
      filter.status = status.trim();
    }

    if (bookmarked === 'true' || bookmarked === true) {
      filter.bookmarked = true;
    }

    if (search && search.trim()) {
      const esc = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { title: { $regex: new RegExp(esc, 'i') } },
        { companyTags: { $regex: new RegExp(esc, 'i') } },
        { chapter: { $regex: new RegExp(esc, 'i') } },
        { pattern: { $regex: new RegExp(esc, 'i') } },
      ];
    }

    const problems = await Problem.find(filter)
      .select('title difficulty topics companyTags articleUrl videoUrl status chapter pattern sequence bookmarked link createdAt')
      .sort({ sequence: 1, title: 1 });

    // Aggregate overall placement progress metrics for this user
    const allPlacementProblems = await Problem.find({
      userId: req.user._id,
      isPlacementSheet: true,
    }).select('difficulty status companyTags chapter pattern bookmarked');

    const total = allPlacementProblems.length;
    let solved = 0;
    let inProgress = 0;
    let revisit = 0;
    let notAttempted = 0;
    let bookmarkedCount = 0;

    let easyTotal = 0, easySolved = 0;
    let mediumTotal = 0, mediumSolved = 0;
    let hardTotal = 0, hardSolved = 0;

    const companyMap = new Map();
    const chapterMap = new Map();
    const patternMap = new Map();

    allPlacementProblems.forEach((p) => {
      if (p.bookmarked) bookmarkedCount++;

      const st = p.status || 'Not Attempted';
      if (st === 'Solved') solved++;
      else if (st === 'In Progress') inProgress++;
      else if (st === 'Revisit') revisit++;
      else notAttempted++;

      if (p.difficulty === 'easy') {
        easyTotal++;
        if (st === 'Solved') easySolved++;
      } else if (p.difficulty === 'medium') {
        mediumTotal++;
        if (st === 'Solved') mediumSolved++;
      } else if (p.difficulty === 'hard') {
        hardTotal++;
        if (st === 'Solved') hardSolved++;
      }

      if (p.chapter) {
        chapterMap.set(p.chapter, (chapterMap.get(p.chapter) || 0) + 1);
      }
      if (p.pattern) {
        patternMap.set(p.pattern, (patternMap.get(p.pattern) || 0) + 1);
      }

      (p.companyTags || []).forEach((c) => {
        const trimmed = c.trim();
        if (trimmed) {
          companyMap.set(trimmed, (companyMap.get(trimmed) || 0) + 1);
        }
      });
    });

    const topCompanies = Array.from(companyMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const chapters = Array.from(chapterMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const patterns = Array.from(patternMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    res.status(200).json({
      success: true,
      data: {
        problems,
        metrics: {
          total,
          solved,
          inProgress,
          revisit,
          notAttempted,
          bookmarked: bookmarkedCount,
          percentSolved: total > 0 ? Math.round((solved / total) * 100) : 0,
          easy: { total: easyTotal, solved: easySolved },
          medium: { total: mediumTotal, solved: mediumSolved },
          hard: { total: hardTotal, solved: hardSolved },
          companies: topCompanies,
          chapters,
          patterns,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/compiler/placement/import-csv
 * @desc    Import / Sync Placement Practice DSA Sheet from CSV text or Google Sheet URL
 * @access  Private
 */
const importPlacementSheet = async (req, res, next) => {
  try {
    const { csvContent, sheetUrl, overwriteStatus } = req.body;

    let contentToParse = csvContent;

    if (!contentToParse && (sheetUrl || !contentToParse)) {
      contentToParse = await fetchGoogleSheetCSV(sheetUrl || DEFAULT_SHEET_URL);
    }

    if (!contentToParse || typeof contentToParse !== 'string' || !contentToParse.trim()) {
      return res.status(400).json({
        success: false,
        message: 'No CSV content provided or Google Sheet could not be read.',
      });
    }

    const result = await importPlacementCSV({
      userId: req.user._id,
      csvContent: contentToParse,
      overwriteStatus: Boolean(overwriteStatus),
    });

    res.status(200).json({
      success: true,
      message: `Successfully imported ${result.imported} new problem(s) and updated ${result.updated} existing problem(s).`,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   PATCH /api/compiler/placement/problems/:id/status
 * @desc    Update problem status ('Solved' | 'In Progress' | 'Revisit' | 'Not Attempted') or bookmark
 * @access  Private
 */
const updatePlacementProblemStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, bookmarked } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID format' });
    }

    const problem = await Problem.findOne({ _id: id, userId: req.user._id });
    if (!problem) {
      return res.status(404).json({ success: false, message: 'Problem not found' });
    }

    if (status && ['Solved', 'In Progress', 'Revisit', 'Not Attempted'].includes(status)) {
      problem.status = status;
    }

    if (typeof bookmarked === 'boolean') {
      problem.bookmarked = bookmarked;
    }

    await problem.save();

    res.status(200).json({
      success: true,
      data: {
        id: problem._id.toString(),
        status: problem.status,
        bookmarked: problem.bookmarked,
      },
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
  getPlacementProblems,
  importPlacementSheet,
  updatePlacementProblemStatus,
};

