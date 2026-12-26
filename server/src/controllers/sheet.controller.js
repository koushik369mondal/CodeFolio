const Sheet = require('../models/Sheet');
const Pattern = require('../models/Pattern');
const PatternProblem = require('../models/PatternProblem');
const UserPatternProgress = require('../models/UserPatternProgress');

/**
 * Helper: compute live user progress for a sheet based on its sourceType.
 */
async function enrichSheetWithProgress(sheet, userId) {
  if (sheet.sourceType === 'pattern_library') {
    const [patternsCount, problems, progressDocs, uniqueCats] = await Promise.all([
      Pattern.countDocuments(),
      PatternProblem.find({}, '_id').lean(),
      UserPatternProgress.find({ userId }).lean(),
      Pattern.distinct('category'),
    ]);

    const problemIdSet = new Set(problems.map((p) => p._id.toString()));
    let solvedCount = 0;
    let attemptedCount = 0;
    let needsRevisionCount = 0;
    let everSolvedCount = 0;

    for (const prog of progressDocs) {
      if (!problemIdSet.has(prog.problemId.toString())) continue;
      if (prog.status === 'solved') solvedCount++;
      else if (prog.status === 'attempted') attemptedCount++;
      else if (prog.status === 'needs_revision') needsRevisionCount++;
      if (prog.everSolved || prog.status === 'solved') everSolvedCount++;
    }

    const totalQuestions = problems.length || sheet.totalQuestions || 0;
    const completionPercentage = totalQuestions > 0 ? Math.round((solvedCount / totalQuestions) * 100) : 0;

    return {
      id: sheet._id.toString(),
      slug: sheet.slug,
      name: sheet.name,
      description: sheet.description,
      category: sheet.category,
      sourceType: sheet.sourceType,
      totalPatterns: patternsCount || sheet.totalPatterns || 0,
      totalQuestions,
      categories: uniqueCats.length ? uniqueCats : sheet.categories || [],
      route: sheet.route || `/sheets/${sheet.slug}`,
      order: sheet.order,
      isActive: sheet.isActive,
      progress: {
        solved: solvedCount,
        attempted: attemptedCount,
        needsRevision: needsRevisionCount,
        remaining: Math.max(0, totalQuestions - solvedCount),
        everSolved: everSolvedCount,
        completionPercentage,
      },
    };
  }

  // Generic future custom sheet fallback (0 until sheet problems are linked)
  const totalQuestions = sheet.totalQuestions || 0;
  return {
    id: sheet._id.toString(),
    slug: sheet.slug,
    name: sheet.name,
    description: sheet.description,
    category: sheet.category,
    sourceType: sheet.sourceType,
    totalPatterns: sheet.totalPatterns || 0,
    totalQuestions,
    categories: sheet.categories || [],
    route: sheet.route || `/sheets/${sheet.slug}`,
    order: sheet.order,
    isActive: sheet.isActive,
    progress: {
      solved: 0,
      attempted: 0,
      needsRevision: 0,
      remaining: totalQuestions,
      everSolved: 0,
      completionPercentage: 0,
    },
  };
}

/**
 * @route   GET /api/sheets
 * @desc    List all active learning sheets with user-specific progress
 * @access  Private
 */
const getSheets = async (req, res, next) => {
  try {
    const sheets = await Sheet.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).lean();
    const enriched = await Promise.all(sheets.map((s) => enrichSheetWithProgress(s, req.user._id)));

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/sheets/:slug
 * @desc    Get single sheet metadata & live progress
 * @access  Private
 */
const getSheetBySlug = async (req, res, next) => {
  try {
    const sheet = await Sheet.findOne({ slug: req.params.slug.toLowerCase(), isActive: true }).lean();
    if (!sheet) {
      return res.status(404).json({ success: false, message: 'Sheet not found' });
    }
    const enriched = await enrichSheetWithProgress(sheet, req.user._id);
    return res.status(200).json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSheets,
  getSheetBySlug,
};
