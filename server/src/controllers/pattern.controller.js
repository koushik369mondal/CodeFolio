const mongoose = require('mongoose');
const Pattern = require('../models/Pattern');
const PatternProblem = require('../models/PatternProblem');
const UserPatternProgress = require('../models/UserPatternProgress');
const UserPatternNote = require('../models/UserPatternNote');
const DailyTracker = require('../models/DailyTracker');

const VALID_STATUSES = ['not_started', 'attempted', 'solved', 'needs_revision'];

const GOLDEN_RULES = [
  {
    number: 1,
    title: 'Understand the pattern before solving problems.',
    detail: 'Recognize the underlying invariant, data structure, and trigger condition before jumping into code.',
  },
  {
    number: 2,
    title: 'If stuck for 30 minutes, review the solution and rewrite it independently.',
    detail: 'Avoid burning hours spinning in circles. Study the core idea, close the solution, and implement from memory.',
  },
  {
    number: 3,
    title: 'Identify the pattern after solving each problem.',
    detail: 'Name the exact pattern and write a 1–2 line takeaway in your notes so recall becomes automatic.',
  },
  {
    number: 4,
    title: 'Fill in the daily tracker consistently.',
    detail: 'Small daily checkpoints compound faster than sporadic weekend marathons.',
  },
  {
    number: 5,
    title: 'During mixed practice, identify the pattern before checking its name.',
    detail: 'Use blind-practice mode during Phase 2 to simulate real interview ambiguity.',
  },
];

/**
 * Helper: loads all patterns, problems, and a user's progress mapped cleanly.
 */
async function buildUserPatternSnapshot(userId) {
  const [patterns, problems, progressDocs] = await Promise.all([
    Pattern.find({}).sort({ patternNumber: 1 }).lean(),
    PatternProblem.find({}).sort({ patternNumber: 1, orderInPattern: 1 }).lean(),
    UserPatternProgress.find({ userId }).lean(),
  ]);

  const progressMap = new Map();
  progressDocs.forEach((doc) => {
    progressMap.set(doc.problemId.toString(), doc);
  });

  const problemsByPattern = new Map();
  problems.forEach((prob) => {
    const key = prob.patternId.toString();
    if (!problemsByPattern.has(key)) problemsByPattern.set(key, []);
    const prog = progressMap.get(prob._id.toString());
    const status = prog?.status || 'not_started';
    problemsByPattern.get(key).push({
      id: prob._id.toString(),
      leetcodeNumber: prob.leetcodeNumber,
      title: prob.title,
      slug: prob.slug,
      difficulty: prob.difficulty,
      patternId: key,
      patternNumber: prob.patternNumber,
      orderInPattern: prob.orderInPattern,
      leetcodeUrl: prob.leetcodeUrl,
      youtubeUrl: prob.youtubeUrl,
      youtubeLinkType: prob.youtubeLinkType || 'search',
      youtubeLabel: prob.youtubeLabel || `Search YouTube: LC ${prob.leetcodeNumber}`,
      progress: {
        status,
        everSolved: Boolean(prog?.everSolved || status === 'solved'),
        notes: prog?.notes || '',
        completedAt: prog?.completedAt || null,
        lastAttemptedAt: prog?.lastAttemptedAt || null,
        revisionCount: prog?.revisionCount || 0,
      },
    });
  });

  const enrichedPatterns = patterns.map((pat) => {
    const patProblems = problemsByPattern.get(pat._id.toString()) || [];
    const total = patProblems.length;
    const solvedCount = patProblems.filter((p) => p.progress.status === 'solved').length;
    const attemptedCount = patProblems.filter((p) => p.progress.status === 'attempted').length;
    const revisionCount = patProblems.filter((p) => p.progress.status === 'needs_revision').length;
    const notStartedCount = patProblems.filter((p) => p.progress.status === 'not_started').length;
    const everSolvedCount = patProblems.filter((p) => p.progress.everSolved).length;
    const completionPercentage = total > 0 ? Math.round((solvedCount / total) * 100) : 0;

    let patternStatus = 'not_started';
    if (total > 0 && solvedCount === total) {
      patternStatus = 'completed';
    } else if (revisionCount > 0 && solvedCount < total) {
      patternStatus = 'needs_revision';
    } else if (solvedCount > 0 || attemptedCount > 0) {
      patternStatus = 'in_progress';
    }

    return {
      id: pat._id.toString(),
      patternNumber: pat.patternNumber,
      slug: pat.slug,
      name: pat.name,
      category: pat.category,
      filterCategories: pat.filterCategories || [],
      scheduledDay: pat.scheduledDay,
      description: pat.description || '',
      problems: patProblems,
      stats: {
        totalProblems: total,
        solvedCount,
        everSolvedCount,
        attemptedCount,
        revisionCount,
        notStartedCount,
        completionPercentage,
        status: patternStatus,
      },
    };
  });

  return enrichedPatterns;
}

/**
 * Helper: compute overall stats from enriched patterns.
 */
function computeOverallStats(enrichedPatterns) {
  const totalPatterns = enrichedPatterns.length;
  let totalProblems = 0;
  let patternsCompleted = 0;
  let patternsInProgress = 0;
  let patternsNotStarted = 0;
  let patternsNeedsRevision = 0;
  let problemsSolved = 0;
  let problemsAttempted = 0;
  let problemsNeedsRevision = 0;
  let problemsNotStarted = 0;
  let everSolvedCount = 0;

  const categoryMap = new Map();
  const recentSolved = [];
  const upcomingRevisions = [];
  const activityByDate = new Map();

  for (const pat of enrichedPatterns) {
    if (pat.stats.status === 'completed') patternsCompleted++;
    else if (pat.stats.status === 'needs_revision') patternsNeedsRevision++;
    else if (pat.stats.status === 'in_progress') patternsInProgress++;
    else patternsNotStarted++;

    const catKey = pat.category;
    if (!categoryMap.has(catKey)) {
      categoryMap.set(catKey, { category: catKey, total: 0, solved: 0, patterns: 0 });
    }
    const cat = categoryMap.get(catKey);
    cat.patterns += 1;

    for (const prob of pat.problems) {
      totalProblems++;
      cat.total++;
      const st = prob.progress.status;
      if (st === 'solved') {
        problemsSolved++;
        cat.solved++;
      } else if (st === 'attempted') {
        problemsAttempted++;
      } else if (st === 'needs_revision') {
        problemsNeedsRevision++;
        upcomingRevisions.push({
          ...prob,
          patternName: pat.name,
          patternSlug: pat.slug,
          patternCategory: pat.category,
        });
      } else {
        problemsNotStarted++;
      }

      if (prob.progress.everSolved) {
        everSolvedCount++;
      }

      if (prob.progress.completedAt) {
        const dStr = new Date(prob.progress.completedAt).toISOString().slice(0, 10);
        activityByDate.set(dStr, (activityByDate.get(dStr) || 0) + 1);
        if (st === 'solved' || prob.progress.everSolved) {
          recentSolved.push({
            ...prob,
            patternName: pat.name,
            patternSlug: pat.slug,
            patternCategory: pat.category,
          });
        }
      } else if (prob.progress.lastAttemptedAt) {
        const dStr = new Date(prob.progress.lastAttemptedAt).toISOString().slice(0, 10);
        activityByDate.set(dStr, (activityByDate.get(dStr) || 0) + 1);
      }
    }
  }

  recentSolved.sort((a, b) => new Date(b.progress.completedAt || 0) - new Date(a.progress.completedAt || 0));
  upcomingRevisions.sort((a, b) => new Date(a.progress.lastAttemptedAt || 0) - new Date(b.progress.lastAttemptedAt || 0));

  const completionPercentage = totalProblems > 0 ? Math.round((problemsSolved / totalProblems) * 100) : 0;

  // Build 7-day rolling window
  const weeklyActivity = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    weeklyActivity.push({
      date: iso,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      count: activityByDate.get(iso) || 0,
    });
  }

  const todayIso = today.toISOString().slice(0, 10);
  const solvedTodayCount = enrichedPatterns.reduce((acc, pat) => {
    return (
      acc +
      pat.problems.filter(
        (p) =>
          p.progress.completedAt &&
          new Date(p.progress.completedAt).toISOString().slice(0, 10) === todayIso &&
          p.progress.everSolved
      ).length
    );
  }, 0);

  return {
    totalPatterns,
    totalProblems,
    patternsCompleted,
    patternsInProgress,
    patternsNotStarted,
    patternsNeedsRevision,
    problemsSolved,
    problemsAttempted,
    problemsNeedsRevision,
    problemsNotStarted,
    everSolvedCount,
    completionPercentage,
    solvedTodayCount,
    categorySummary: Array.from(categoryMap.values()).map((c) => ({
      ...c,
      percentage: c.total > 0 ? Math.round((c.solved / c.total) * 100) : 0,
    })),
    recentSolved: recentSolved.slice(0, 6),
    upcomingRevisions: upcomingRevisions.slice(0, 6),
    weeklyActivity,
  };
}

/**
 * Helper: compute tracker day streak from completed days array
 */
function computeDayStreak(days) {
  const completedSet = new Set(days.filter((d) => d.completed).map((d) => d.dayNumber));
  let longest = 0;
  let temp = 0;
  let current = 0;

  for (let d = 1; d <= 45; d++) {
    if (completedSet.has(d)) {
      temp++;
      if (temp > longest) longest = temp;
    } else {
      temp = 0;
    }
  }

  // Current streak ending at the highest completed day
  const maxCompleted = days
    .filter((d) => d.completed)
    .reduce((max, d) => Math.max(max, d.dayNumber), 0);

  if (maxCompleted > 0) {
    for (let d = maxCompleted; d >= 1; d--) {
      if (completedSet.has(d)) current++;
      else break;
    }
  }

  return { currentStreak: current, longestStreak: longest, totalCompletedDays: completedSet.size };
}

/**
 * @route   GET /api/patterns
 * @desc    List all 56 patterns with 112 problems and user progress
 * @access  Private
 */
const getPatterns = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { search = '', status = 'all', category = 'all', difficulty = 'all', day = '', sort = 'number' } = req.query;

    const enriched = await buildUserPatternSnapshot(userId);
    const overview = computeOverallStats(enriched);

    let filtered = [...enriched];

    // Search across pattern name, number, category, problem title, leetcode number
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((pat) => {
        if (pat.name.toLowerCase().includes(q)) return true;
        if (pat.category.toLowerCase().includes(q)) return true;
        if (String(pat.patternNumber).padStart(2, '0').includes(q) || String(pat.patternNumber) === q) return true;
        return pat.problems.some(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            String(p.leetcodeNumber).includes(q) ||
            `lc ${p.leetcodeNumber}`.includes(q) ||
            `lc${p.leetcodeNumber}`.includes(q)
        );
      });
    }

    // Status filter
    if (status && status !== 'all') {
      const st = status.toLowerCase();
      if (st === 'not_started') {
        filtered = filtered.filter((p) => p.stats.status === 'not_started');
      } else if (st === 'in_progress') {
        filtered = filtered.filter((p) => p.stats.status === 'in_progress');
      } else if (st === 'completed') {
        filtered = filtered.filter((p) => p.stats.status === 'completed');
      } else if (st === 'needs_revision') {
        filtered = filtered.filter((p) => p.problems.some((pr) => pr.progress.status === 'needs_revision'));
      }
    }

    // Category filter (matches normalized filterCategories or raw category)
    if (category && category !== 'all') {
      const catLower = category.toLowerCase();
      filtered = filtered.filter((p) => {
        if (p.category.toLowerCase() === catLower) return true;
        if ((p.filterCategories || []).some((c) => c.toLowerCase() === catLower)) return true;
        return false;
      });
    }

    // Difficulty filter (keep patterns containing at least one matching problem)
    if (difficulty && difficulty !== 'all') {
      const diffLower = difficulty.toLowerCase();
      filtered = filtered.filter((p) => p.problems.some((pr) => pr.difficulty === diffLower));
    }

    // Scheduled Day filter
    if (day && !isNaN(Number(day))) {
      filtered = filtered.filter((p) => p.scheduledDay === Number(day));
    }

    // Sorting
    if (sort === 'completion_desc') {
      filtered.sort((a, b) => b.stats.completionPercentage - a.stats.completionPercentage || a.patternNumber - b.patternNumber);
    } else if (sort === 'completion_asc') {
      filtered.sort((a, b) => a.stats.completionPercentage - b.stats.completionPercentage || a.patternNumber - b.patternNumber);
    } else if (sort === 'day') {
      filtered.sort((a, b) => a.scheduledDay - b.scheduledDay || a.patternNumber - b.patternNumber);
    } else {
      filtered.sort((a, b) => a.patternNumber - b.patternNumber);
    }

    return res.status(200).json({
      success: true,
      data: {
        patterns: filtered,
        overview,
        goldenRules: GOLDEN_RULES,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/patterns/stats
 * @desc    Overview statistics for dashboard and analytics integration
 * @access  Private
 */
const getPatternStats = async (req, res, next) => {
  try {
    const enriched = await buildUserPatternSnapshot(req.user._id);
    const stats = computeOverallStats(enriched);
    const trackerDocs = await DailyTracker.find({ userId: req.user._id }).lean();

    const phase1Days = trackerDocs.filter((d) => d.phase === 1);
    const phase2Days = trackerDocs.filter((d) => d.phase === 2);

    // Find next uncompleted pattern to continue learning
    const continuePattern =
      enriched.find((p) => p.stats.status === 'in_progress') ||
      enriched.find((p) => p.stats.status === 'needs_revision') ||
      enriched.find((p) => p.stats.status === 'not_started') ||
      enriched[0] ||
      null;

    return res.status(200).json({
      success: true,
      data: {
        ...stats,
        continuePattern: continuePattern
          ? {
              patternNumber: continuePattern.patternNumber,
              slug: continuePattern.slug,
              name: continuePattern.name,
              category: continuePattern.category,
              scheduledDay: continuePattern.scheduledDay,
              solvedCount: continuePattern.stats.solvedCount,
              totalProblems: continuePattern.stats.totalProblems,
              completionPercentage: continuePattern.stats.completionPercentage,
              nextProblem:
                continuePattern.problems.find((p) => p.progress.status !== 'solved') ||
                continuePattern.problems[0] ||
                null,
            }
          : null,
        tracker: {
          phase1CompletedDays: phase1Days.filter((d) => d.completed).length,
          phase2CompletedDays: phase2Days.filter((d) => d.completed).length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/patterns/tracker
 * @desc    Get Phase 1 (45 days) and Phase 2 (45 days) learning trackers
 * @access  Private
 */
const getDailyTracker = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [enriched, trackerDocs] = await Promise.all([
      buildUserPatternSnapshot(userId),
      DailyTracker.find({ userId }).lean(),
    ]);

    const trackerMap = new Map();
    trackerDocs.forEach((doc) => {
      trackerMap.set(`${doc.phase}-${doc.dayNumber}`, doc);
    });

    // Group patterns by scheduledDay (1..28)
    const patternsByDay = new Map();
    enriched.forEach((p) => {
      if (!patternsByDay.has(p.scheduledDay)) patternsByDay.set(p.scheduledDay, []);
      patternsByDay.get(p.scheduledDay).push(p);
    });

    // Build Phase 1 (Days 1-45)
    const phase1Days = [];
    for (let day = 1; day <= 45; day++) {
      const saved = trackerMap.get(`1-${day}`);
      const isBuffer = day > 28;
      const dayPatterns = isBuffer ? [] : patternsByDay.get(day) || [];
      const totalScheduledProblems = isBuffer
        ? saved?.targetProblems || 4
        : dayPatterns.reduce((sum, p) => sum + p.problems.length, 0);
      const solvedScheduledProblems = isBuffer
        ? saved?.completedProblems || 0
        : dayPatterns.reduce((sum, p) => sum + p.stats.solvedCount, 0);
      const dailyCompletionPercentage = isBuffer
        ? saved?.completed
          ? 100
          : totalScheduledProblems > 0
          ? Math.min(100, Math.round(((saved?.completedProblems || 0) / totalScheduledProblems) * 100))
          : 0
        : totalScheduledProblems > 0
        ? Math.round((solvedScheduledProblems / totalScheduledProblems) * 100)
        : 0;

      phase1Days.push({
        phase: 1,
        dayNumber: day,
        isBuffer,
        dayType: isBuffer ? 'buffer_revision' : 'pattern_learning',
        assignedPatterns: dayPatterns.map((p) => ({
          patternNumber: p.patternNumber,
          slug: p.slug,
          name: p.name,
          category: p.category,
          solvedCount: p.stats.solvedCount,
          totalProblems: p.stats.totalProblems,
          completionPercentage: p.stats.completionPercentage,
        })),
        completed: Boolean(saved?.completed),
        completedProblems: isBuffer ? saved?.completedProblems || 0 : solvedScheduledProblems,
        targetProblems: totalScheduledProblems,
        dailyCompletionPercentage,
        revisionCount: saved?.revisionCount || 0,
        notes: saved?.notes || '',
        completedAt: saved?.completedAt || null,
      });
    }

    // Build Phase 2 (Days 1-45): Mixed Practice
    const phase2Days = [];
    for (let day = 1; day <= 45; day++) {
      const saved = trackerMap.get(`2-${day}`);
      const target = saved?.targetProblems || 4;
      const done = saved?.completedProblems || 0;
      const dailyCompletionPercentage = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0;

      phase2Days.push({
        phase: 2,
        dayNumber: day,
        completed: Boolean(saved?.completed),
        completedProblems: done,
        targetProblems: target,
        dailyCompletionPercentage,
        revisionCount: saved?.revisionCount || 0,
        blindMode: Boolean(saved?.blindMode),
        notes: saved?.notes || '',
        completedAt: saved?.completedAt || null,
      });
    }

    const phase1Stats = {
      ...computeDayStreak(phase1Days),
      totalProblemsCompleted: phase1Days.reduce((s, d) => s + d.completedProblems, 0),
      totalTargetProblems: phase1Days.reduce((s, d) => s + d.targetProblems, 0),
      totalRevisions: phase1Days.reduce((s, d) => s + d.revisionCount, 0),
    };

    const phase2Stats = {
      ...computeDayStreak(phase2Days),
      totalProblemsCompleted: phase2Days.reduce((s, d) => s + d.completedProblems, 0),
      totalTargetProblems: phase2Days.reduce((s, d) => s + d.targetProblems, 0),
      totalRevisions: phase2Days.reduce((s, d) => s + d.revisionCount, 0),
    };

    return res.status(200).json({
      success: true,
      data: {
        phase1: {
          days: phase1Days,
          stats: phase1Stats,
        },
        phase2: {
          days: phase2Days,
          stats: phase2Stats,
        },
        goldenRules: GOLDEN_RULES,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/patterns/tracker/:phase/:dayNumber
 * @desc    Update a single day entry in Phase 1 or Phase 2 tracker
 * @access  Private
 */
const updateDailyTracker = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const phase = Number(req.params.phase);
    const dayNumber = Number(req.params.dayNumber);

    if (![1, 2].includes(phase) || !Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 45) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phase (must be 1 or 2) or dayNumber (must be 1–45).',
      });
    }

    const existing = await DailyTracker.findOne({ userId, phase, dayNumber });
    const update = {};

    if (typeof req.body.completed === 'boolean') {
      update.completed = req.body.completed;
      update.completedAt = req.body.completed ? existing?.completedAt || new Date() : null;
    }
    if (req.body.completedProblems !== undefined) {
      const val = Number(req.body.completedProblems);
      if (isNaN(val) || val < 0 || val > 50) {
        return res.status(400).json({ success: false, message: 'completedProblems must be between 0 and 50.' });
      }
      update.completedProblems = Math.round(val);
    }
    if (req.body.targetProblems !== undefined) {
      const val = Number(req.body.targetProblems);
      if (isNaN(val) || val < 1 || val > 20) {
        return res.status(400).json({ success: false, message: 'targetProblems must be between 1 and 20.' });
      }
      update.targetProblems = Math.round(val);
    }
    if (req.body.revisionCount !== undefined) {
      const val = Number(req.body.revisionCount);
      if (isNaN(val) || val < 0 || val > 100) {
        return res.status(400).json({ success: false, message: 'revisionCount must be between 0 and 100.' });
      }
      update.revisionCount = Math.round(val);
    }
    if (typeof req.body.blindMode === 'boolean') {
      update.blindMode = req.body.blindMode;
    }
    if (typeof req.body.notes === 'string') {
      update.notes = req.body.notes.trim().slice(0, 1000);
    }

    const doc = await DailyTracker.findOneAndUpdate(
      { userId, phase, dayNumber },
      { $set: update, $setOnInsert: { userId, phase, dayNumber } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      data: doc.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/patterns/daily-practice
 * @desc    Returns today's scheduled patterns, pending revisions, mixed blind-practice picks, and golden rules
 * @access  Private
 */
const getDailyPractice = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const [enriched, trackerDocs] = await Promise.all([
      buildUserPatternSnapshot(userId),
      DailyTracker.find({ userId }).lean(),
    ]);

    const overview = computeOverallStats(enriched);

    // Determine active day: first uncompleted day 1-28, else first incomplete buffer day
    const completedDaySet = new Set(trackerDocs.filter((d) => d.phase === 1 && d.completed).map((d) => d.dayNumber));
    let activeDay = 1;
    for (let d = 1; d <= 28; d++) {
      const dayPats = enriched.filter((p) => p.scheduledDay === d);
      const allSolved = dayPats.length > 0 && dayPats.every((p) => p.stats.status === 'completed');
      if (!completedDaySet.has(d) && !allSolved) {
        activeDay = d;
        break;
      }
      if (d === 28) activeDay = 29;
    }

    const scheduledPatterns = activeDay <= 28 ? enriched.filter((p) => p.scheduledDay === activeDay) : [];

    // Pending revision problems
    const revisionProblems = [];
    enriched.forEach((pat) => {
      pat.problems.forEach((prob) => {
        if (prob.progress.status === 'needs_revision' || prob.progress.status === 'attempted') {
          revisionProblems.push({
            ...prob,
            patternName: pat.name,
            patternSlug: pat.slug,
            patternCategory: pat.category,
          });
        }
      });
    });

    // Deterministic daily mixed-practice selection: 4 problems from 4 different patterns
    const daySeed = new Date().toISOString().slice(0, 10).split('-').reduce((s, n) => s + Number(n), 0);
    const unsolvedPatterns = enriched.filter((p) => p.problems.some((pr) => pr.progress.status !== 'solved'));
    const candidatePool = unsolvedPatterns.length >= 4 ? unsolvedPatterns : enriched;
    const mixedPicks = [];
    const usedPatternNums = new Set();

    for (let i = 0; i < candidatePool.length && mixedPicks.length < 4; i++) {
      const idx = (daySeed * 7 + i * 13) % candidatePool.length;
      const pat = candidatePool[idx];
      if (!pat || usedPatternNums.has(pat.patternNumber)) continue;
      usedPatternNums.add(pat.patternNumber);
      const prob = pat.problems.find((p) => p.progress.status !== 'solved') || pat.problems[0];
      if (prob) {
        mixedPicks.push({
          ...prob,
          patternNumber: pat.patternNumber,
          patternName: pat.name,
          patternSlug: pat.slug,
          patternCategory: pat.category,
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        activeDay,
        isBufferPhase: activeDay > 28,
        scheduledPatterns,
        revisionProblems: revisionProblems.slice(0, 8),
        mixedPicks,
        overview,
        goldenRules: GOLDEN_RULES,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/patterns/:slug
 * @desc    Single pattern detail page data with user notes & problems
 * @access  Private
 */
const getPatternBySlug = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { slug } = req.params;

    const enriched = await buildUserPatternSnapshot(userId);
    const idx = enriched.findIndex((p) => p.slug === slug.toLowerCase());

    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Pattern not found' });
    }

    const pattern = enriched[idx];
    const prevPattern = idx > 0 ? { slug: enriched[idx - 1].slug, name: enriched[idx - 1].name, patternNumber: enriched[idx - 1].patternNumber } : null;
    const nextPattern = idx < enriched.length - 1 ? { slug: enriched[idx + 1].slug, name: enriched[idx + 1].name, patternNumber: enriched[idx + 1].patternNumber } : null;

    const noteDoc = await UserPatternNote.findOne({ userId, patternId: pattern.id }).lean();

    return res.status(200).json({
      success: true,
      data: {
        pattern,
        userNotes: {
          explanation: noteDoc?.explanation || '',
          whenToUse: noteDoc?.whenToUse || '',
          coreIntuition: noteDoc?.coreIntuition || '',
          commonApproaches: noteDoc?.commonApproaches || '',
          personalNotes: noteDoc?.personalNotes || '',
          updatedAt: noteDoc?.updatedAt || null,
        },
        navigation: {
          prev: prevPattern,
          next: nextPattern,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/patterns/:slug/notes
 * @desc    Save personal pattern explanation / notes
 * @access  Private
 */
const savePatternNotes = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { slug } = req.params;

    const pattern = await Pattern.findOne({ slug: slug.toLowerCase() }).lean();
    if (!pattern) {
      return res.status(404).json({ success: false, message: 'Pattern not found' });
    }

    const update = {};
    const fields = ['explanation', 'whenToUse', 'coreIntuition', 'commonApproaches', 'personalNotes'];
    for (const f of fields) {
      if (typeof req.body[f] === 'string') {
        update[f] = req.body[f].slice(0, 10000);
      }
    }

    const saved = await UserPatternNote.findOneAndUpdate(
      { userId, patternId: pattern._id },
      { $set: update, $setOnInsert: { userId, patternId: pattern._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      success: true,
      data: {
        explanation: saved.explanation,
        whenToUse: saved.whenToUse,
        coreIntuition: saved.coreIntuition,
        commonApproaches: saved.commonApproaches,
        personalNotes: saved.personalNotes,
        updatedAt: saved.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/patterns/problems/:problemId/progress
 * @desc    Update individual problem status/notes with non-destructive historical tracking
 * @access  Private
 */
const updateProblemProgress = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { problemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      return res.status(400).json({ success: false, message: 'Invalid problem ID' });
    }

    const problem = await PatternProblem.findById(problemId).lean();
    if (!problem) {
      return res.status(404).json({ success: false, message: 'Pattern problem not found' });
    }

    const existing = await UserPatternProgress.findOne({ userId, problemId: problem._id });
    const update = {};

    if (req.body.status !== undefined) {
      const nextStatus = String(req.body.status).toLowerCase();
      if (!VALID_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
        });
      }

      const prevStatus = existing?.status || 'not_started';
      update.status = nextStatus;

      const now = new Date();
      if (nextStatus === 'solved') {
        update.everSolved = true;
        // Preserve original completion timestamp if already solved once
        if (!existing?.completedAt) {
          update.completedAt = now;
        }
        update.lastAttemptedAt = now;
      } else if (nextStatus === 'needs_revision') {
        // Never corrupt everSolved or completedAt when moving Solved -> Needs Revision
        if (prevStatus === 'solved' || existing?.everSolved) {
          update.everSolved = true;
        }
        if (prevStatus !== 'needs_revision') {
          update.revisionCount = (existing?.revisionCount || 0) + 1;
        }
        update.lastAttemptedAt = now;
      } else if (nextStatus === 'attempted') {
        if (prevStatus === 'solved' || existing?.everSolved) {
          update.everSolved = true;
        }
        update.lastAttemptedAt = now;
      }
      // If changing to not_started, preserve historical everSolved/completedAt so statistics aren't corrupted
    }

    if (typeof req.body.notes === 'string') {
      update.notes = req.body.notes.slice(0, 5000);
    }

    const saved = await UserPatternProgress.findOneAndUpdate(
      { userId, problemId: problem._id },
      { $set: update, $setOnInsert: { userId, problemId: problem._id } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Recalculate overview & updated pattern completion
    const enriched = await buildUserPatternSnapshot(userId);
    const updatedPattern = enriched.find((p) => p.id === problem.patternId.toString());
    const overview = computeOverallStats(enriched);

    // Sync Phase 1 scheduled day's completedProblems count without overriding user's manual completed toggle unless all solved
    if (updatedPattern) {
      const dayPatterns = enriched.filter((p) => p.scheduledDay === updatedPattern.scheduledDay);
      const daySolvedCount = dayPatterns.reduce((sum, p) => sum + p.stats.solvedCount, 0);
      const dayTotalCount = dayPatterns.reduce((sum, p) => sum + p.problems.length, 0);
      await DailyTracker.findOneAndUpdate(
        { userId, phase: 1, dayNumber: updatedPattern.scheduledDay },
        {
          $set: {
            completedProblems: daySolvedCount,
            targetProblems: dayTotalCount,
          },
          $setOnInsert: {
            userId,
            phase: 1,
            dayNumber: updatedPattern.scheduledDay,
            completed: false,
          },
        },
        { upsert: true }
      );
    }

    return res.status(200).json({
      success: true,
      data: {
        problemId: problem._id.toString(),
        progress: {
          status: saved.status,
          everSolved: saved.everSolved,
          notes: saved.notes,
          completedAt: saved.completedAt,
          lastAttemptedAt: saved.lastAttemptedAt,
          revisionCount: saved.revisionCount,
        },
        patternStats: updatedPattern?.stats || null,
        overview,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPatterns,
  getPatternStats,
  getPatternBySlug,
  savePatternNotes,
  updateProblemProgress,
  getDailyTracker,
  updateDailyTracker,
  getDailyPractice,
};
