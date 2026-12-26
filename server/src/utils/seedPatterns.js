const Pattern = require('../models/Pattern');
const PatternProblem = require('../models/PatternProblem');
const Sheet = require('../models/Sheet');
const patternLibraryData = require('../data/patternLibraryData');

/**
 * Idempotently seeds all 56 DSA patterns and 112 LeetCode problems.
 * Safe to run repeatedly on startup or via CLI; preserves all UserPatternProgress records.
 */
async function seedPatternLibrary({ forceUpdate = false } = {}) {
  const existingPatternCount = await Pattern.countDocuments();
  const existingProblemCount = await PatternProblem.countDocuments();

  // Always ensure the canonical DSA Pattern Sheet entry exists in the dynamic Sheets catalog
  const uniqueCategories = Array.from(new Set(patternLibraryData.map((p) => p.category)));
  await Sheet.findOneAndUpdate(
    { slug: 'dsa-pattern-sheet' },
    {
      $set: {
        name: 'DSA Pattern Sheet',
        description: 'Structured 28-day curriculum covering 56 essential algorithmic patterns and 112 verified LeetCode problems.',
        category: 'DSA',
        sourceType: 'pattern_library',
        totalPatterns: patternLibraryData.length,
        totalQuestions: patternLibraryData.reduce((s, p) => s + p.problems.length, 0),
        categories: uniqueCategories,
        route: '/sheets/dsa-pattern-sheet',
        order: 1,
        isActive: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  if (!forceUpdate && existingPatternCount === 56 && existingProblemCount === 112) {
    return { skipped: true, patterns: existingPatternCount, problems: existingProblemCount };
  }

  let patternsUpserted = 0;
  let problemsUpserted = 0;

  for (const patData of patternLibraryData) {
    const pattern = await Pattern.findOneAndUpdate(
      { patternNumber: patData.patternNumber },
      {
        $set: {
          slug: patData.slug,
          name: patData.name,
          category: patData.category,
          filterCategories: patData.filterCategories || [patData.category],
          scheduledDay: patData.scheduledDay,
          description: patData.description || '',
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    patternsUpserted++;

    for (const probData of patData.problems) {
      await PatternProblem.findOneAndUpdate(
        { leetcodeNumber: probData.leetcodeNumber },
        {
          $set: {
            title: probData.title,
            slug: probData.slug,
            difficulty: probData.difficulty,
            patternId: pattern._id,
            patternNumber: patData.patternNumber,
            orderInPattern: probData.orderInPattern,
            leetcodeUrl: probData.leetcodeUrl,
            youtubeUrl: probData.youtubeUrl,
            youtubeLinkType: probData.youtubeLinkType || 'search',
            youtubeLabel: probData.youtubeLabel || `Search YouTube: LC ${probData.leetcodeNumber}`,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      problemsUpserted++;
    }
  }

  return { skipped: false, patterns: patternsUpserted, problems: problemsUpserted };
}

module.exports = { seedPatternLibrary };
