const mongoose = require('mongoose');
const User = require('../models/User');
const Problem = require('../models/Problem');
const Attempt = require('../models/Attempt');
const UserPatternProgress = require('../models/UserPatternProgress');
const PatternProblem = require('../models/PatternProblem');
const ConnectedPlatform = require('../models/ConnectedPlatform');
const PlatformStatistics = require('../models/PlatformStatistics');

// Backend-authoritative scoring table (validated strictly server-side)
const POINTS_BY_DIFFICULTY = Object.freeze({
  easy: 10,
  medium: 20,
  hard: 35,
});

const VALID_PERIODS = new Set(['global', 'weekly', 'monthly']);
const PERIOD_DAYS = Object.freeze({
  weekly: 7,
  monthly: 30,
});

// Explicit demo/seed accounts created by repository scripts (never filters by display name)
const EXCLUDED_ACCOUNT_EMAILS = [
  'demo@codefolio.local',
  'demo@dsa-tracker.local',
  'importer@test.com',
];
const EXCLUDED_EMAIL_SET = new Set(EXCLUDED_ACCOUNT_EMAILS);
const RESERVED_TEST_DOMAIN_REGEX = /(?:^|\.)(local|test|invalid)$/i;
const RESERVED_EXAMPLE_DOMAIN_REGEX = /^example\.(com|org|net)$/i;

/**
 * MongoDB query filter to include only genuine registered user accounts.
 * Existing users created before `isDemo` / `isTest` / `accountType` existed
 * are included unless flagged or using a reserved seed/test email domain.
 */
const REAL_USER_QUERY = {
  isDemo: { $ne: true },
  isTest: { $ne: true },
  $or: [{ accountType: 'standard' }, { accountType: { $exists: false } }, { accountType: null }],
  email: {
    $nin: EXCLUDED_ACCOUNT_EMAILS,
    $not: /(@example\.(com|org|net)$|\.(local|test|invalid)$)/i,
  },
};

function isGenuineRegisteredUser(user) {
  if (!user || !user.email) return false;
  if (user.isDemo === true || user.isTest === true) return false;
  if (user.accountType && user.accountType !== 'standard') return false;
  const email = String(user.email).trim().toLowerCase();
  if (EXCLUDED_EMAIL_SET.has(email)) return false;
  const domain = email.split('@')[1] || '';
  if (!domain) return false;
  if (RESERVED_EXAMPLE_DOMAIN_REGEX.test(domain) || RESERVED_TEST_DOMAIN_REGEX.test(domain)) {
    return false;
  }
  return true;
}

// Lightweight in-memory cache so searches/pagination don't re-scan collections repeatedly
const leaderboardCache = new Map();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

function toUtcDayKey(date) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function getCutoffDate(period) {
  const days = PERIOD_DAYS[period];
  if (!days) return null;
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  now.setUTCDate(now.getUTCDate() - (days - 1));
  return now;
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/^\d+[\.\-\s]+/, '')
    .replace(/[^a-z0-9]/g, '');
}

function normalizeUrl(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '');
}

function normalizeDifficulty(diff) {
  const d = String(diff || '').toLowerCase().trim();
  if (d === 'easy' || d === 'medium' || d === 'hard') return d;
  return 'medium';
}

function buildProblemAliases(problem) {
  const aliases = [];
  if (problem.externalId) {
    const ext = String(problem.externalId).toLowerCase().trim();
    aliases.push(`ext:${ext}`);
    if (ext.startsWith('leetcode:')) {
      aliases.push(`lc:${ext.slice('leetcode:'.length)}`);
    }
  }
  if (problem.leetcodeSlug) {
    const slug = String(problem.leetcodeSlug).toLowerCase().trim();
    aliases.push(`lc:${slug}`);
    aliases.push(`ext:leetcode:${slug}`);
  }
  const url = normalizeUrl(problem.link || problem.leetcodeUrl);
  if (url) {
    aliases.push(`url:${url}`);
    const lcMatch = url.match(/leetcode\.com\/problems\/([^/]+)/i);
    if (lcMatch) {
      aliases.push(`lc:${lcMatch[1].toLowerCase()}`);
      aliases.push(`ext:leetcode:${lcMatch[1].toLowerCase()}`);
    }
  }
  if (problem.title) {
    aliases.push(`title:${String(problem.platform || 'other').toLowerCase()}:${normalizeText(problem.title)}`);
  }
  return aliases;
}

/**
 * Computes current & longest daily practice streak from unique YYYY-MM-DD UTC day keys.
 */
function computeStreaks(daySet) {
  if (!daySet || daySet.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const sortedDays = Array.from(daySet).sort();
  let longestStreak = 1;
  let running = 1;

  for (let i = 1; i < sortedDays.length; i++) {
    const prev = Date.parse(`${sortedDays[i - 1]}T00:00:00Z`);
    const curr = Date.parse(`${sortedDays[i]}T00:00:00Z`);
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);

  let currentStreak = 0;
  let cursorKey = daySet.has(todayKey)
    ? todayKey
    : daySet.has(yesterdayKey)
    ? yesterdayKey
    : null;

  if (cursorKey) {
    let cursorMs = Date.parse(`${cursorKey}T00:00:00Z`);
    while (daySet.has(new Date(cursorMs).toISOString().slice(0, 10))) {
      currentStreak += 1;
      cursorMs -= 86400000;
    }
  }

  return { currentStreak, longestStreak };
}

/**
 * Builds a safe public handle without ever leaking a user's email address.
 */
function buildPublicUsername(user, connectedPlatformMap) {
  for (const plat of ['leetcode', 'codeforces', 'gfg', 'codechef']) {
    const conn = connectedPlatformMap?.get(plat);
    if (conn && conn.username) return conn.username;
    const legacy = user?.connectedPlatforms?.[plat];
    if (legacy?.isConnected && legacy.handle) return legacy.handle;
  }
  const slug = String(user?.name || 'coder')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20) || 'coder';
  const suffix = String(user?._id || '').slice(-4).toLowerCase();
  return suffix ? `${slug}-${suffix}` : slug;
}

/**
 * Computes the complete, deduplicated, backend-validated leaderboard for a period.
 * Repeated attempts or solving the same problem in both Problems and Pattern Sheet
 * never earn duplicate points.
 */
async function computeLeaderboard(period = 'global') {
  const safePeriod = VALID_PERIODS.has(period) ? period : 'global';
  const cached = leaderboardCache.get(safePeriod);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.entries;
  }

  const cutoff = getCutoffDate(safePeriod);
  const cutoffMs = cutoff ? cutoff.getTime() : null;
  const nowMs = Date.now();

  const [rawUsers, problemDocs, solvedAttemptsAgg, allAttemptDaysAgg, patternProgressDocs, patternProblems, connectedDocs] =
    await Promise.all([
      User.find(REAL_USER_QUERY).select('name email avatar createdAt connectedPlatforms isDemo isTest accountType').lean(),
      Problem.find({}).select('_id userId title platform link externalId difficulty').lean(),
      // First solved timestamp per unique (userId, problemId) to prevent duplicate points
      Attempt.aggregate([
        { $match: { status: 'solved', attemptedAt: { $exists: true, $ne: null } } },
        {
          $group: {
            _id: { userId: '$userId', problemId: '$problemId' },
            firstSolvedAt: { $min: '$attemptedAt' },
          },
        },
      ]),
      // Distinct practice dates per user across all attempt statuses for streaks & active days
      Attempt.aggregate([
        { $match: { attemptedAt: { $exists: true, $ne: null } } },
        {
          $project: {
            userId: 1,
            day: { $dateToString: { format: '%Y-%m-%d', date: '$attemptedAt', onNull: '' } },
          },
        },
        { $match: { day: { $ne: '' } } },
        { $group: { _id: '$userId', days: { $addToSet: '$day' } } },
      ]),
      UserPatternProgress.find({
        $or: [{ status: 'solved' }, { everSolved: true }, { lastAttemptedAt: { $ne: null } }],
      })
        .select('userId problemId status everSolved completedAt lastAttemptedAt updatedAt')
        .lean(),
      PatternProblem.find({}).select('_id title slug difficulty leetcodeUrl').lean(),
      ConnectedPlatform.find({
        connectionStatus: { $in: ['connected', 'sync_failed'] },
        username: { $ne: '' },
      })
        .select('userId platform username')
        .lean(),
    ]);

  // Secondary defense-in-depth filter ensuring only genuine users enter any period's rankings
  const users = rawUsers.filter(isGenuineRegisteredUser);

  const problemById = new Map(problemDocs.map((p) => [p._id.toString(), p]));
  const patternProblemById = new Map(patternProblems.map((p) => [p._id.toString(), p]));

  // Map userId -> Map<platform, conn>
  const userPlatformsMap = new Map();
  for (const conn of connectedDocs) {
    const uid = conn.userId.toString();
    if (!userPlatformsMap.has(uid)) userPlatformsMap.set(uid, new Map());
    userPlatformsMap.get(uid).set(conn.platform, conn);
  }

  // Track per-user unique solved problems and alias map for strict cross-source deduplication
  const userSolvedMap = new Map();
  const userAliasMap = new Map();
  // Track per-user unique practice days (all-time, for currentStreak) and period days
  const userAllDaysMap = new Map();
  const userPeriodDaysMap = new Map();

  const ensureSets = (uid) => {
    if (!userSolvedMap.has(uid)) userSolvedMap.set(uid, new Map());
    if (!userAliasMap.has(uid)) userAliasMap.set(uid, new Map());
    if (!userAllDaysMap.has(uid)) userAllDaysMap.set(uid, new Set());
    if (!userPeriodDaysMap.has(uid)) userPeriodDaysMap.set(uid, new Set());
  };

  const registerSolvedProblem = (uid, aliases, solvedMs, difficulty) => {
    if (!aliases.length) return;
    ensureSets(uid);
    const solvedMap = userSolvedMap.get(uid);
    const aliasMap = userAliasMap.get(uid);

    // Find if any alias already maps to a solved entry
    let existingId = null;
    for (const a of aliases) {
      if (aliasMap.has(a)) {
        existingId = aliasMap.get(a);
        break;
      }
    }

    if (existingId) {
      const existing = solvedMap.get(existingId);
      if (existing && solvedMs < existing.solvedAtMs) {
        existing.solvedAtMs = solvedMs;
      }
      for (const a of aliases) aliasMap.set(a, existingId);
    } else {
      const primaryId = aliases[0];
      solvedMap.set(primaryId, { solvedAtMs: solvedMs, difficulty });
      for (const a of aliases) aliasMap.set(a, primaryId);
    }
  };

  // Seed all-time attempt days
  for (const row of allAttemptDaysAgg) {
    const uid = row._id.toString();
    ensureSets(uid);
    const allDays = userAllDaysMap.get(uid);
    const periodDays = userPeriodDaysMap.get(uid);
    for (const day of row.days || []) {
      const dayMs = Date.parse(`${day}T00:00:00Z`);
      if (Number.isNaN(dayMs) || dayMs > nowMs + 86400000) continue;
      allDays.add(day);
      if (cutoffMs === null || dayMs >= cutoffMs) {
        periodDays.add(day);
      }
    }
  }

  // Register unique solved problems from Attempt collection (earliest solve timestamp wins)
  for (const row of solvedAttemptsAgg) {
    const uid = row._id.userId.toString();
    const prob = problemById.get(row._id.problemId.toString());
    if (!prob) continue;

    // Clamp future timestamps safely to now
    const rawMs = new Date(row.firstSolvedAt).getTime();
    if (Number.isNaN(rawMs)) continue;
    const solvedMs = Math.min(rawMs, nowMs);

    registerSolvedProblem(uid, buildProblemAliases(prob), solvedMs, normalizeDifficulty(prob.difficulty));
  }

  // Merge unique solved Pattern Sheet problems (deduplicated against Attempt problems)
  for (const prog of patternProgressDocs) {
    const uid = prog.userId.toString();
    const pp = patternProblemById.get(prog.problemId.toString());
    if (!pp) continue;

    ensureSets(uid);

    // Record practice activity dates for streaks / active days
    for (const dt of [prog.completedAt, prog.lastAttemptedAt]) {
      const key = toUtcDayKey(dt);
      if (!key) continue;
      const ms = Date.parse(`${key}T00:00:00Z`);
      if (ms <= nowMs + 86400000) {
        userAllDaysMap.get(uid).add(key);
        if (cutoffMs === null || ms >= cutoffMs) {
          userPeriodDaysMap.get(uid).add(key);
        }
      }
    }

    if (prog.status === 'solved' || prog.everSolved) {
      const solvedDate = prog.completedAt || prog.lastAttemptedAt || prog.updatedAt;
      const rawMs = solvedDate ? new Date(solvedDate).getTime() : NaN;
      if (Number.isNaN(rawMs)) continue;
      const solvedMs = Math.min(rawMs, nowMs);

      const aliases = buildProblemAliases({
        leetcodeSlug: pp.slug,
        link: pp.leetcodeUrl,
        platform: 'leetcode',
        title: pp.title,
      });
      registerSolvedProblem(uid, aliases, solvedMs, normalizeDifficulty(pp.difficulty));
    }
  }

  // Compute final scoring entry per registered user
  const entries = users.map((u) => {
    const uid = u._id.toString();
    const solvedMap = userSolvedMap.get(uid) || new Map();
    const allDays = userAllDaysMap.get(uid) || new Set();
    const periodDays = userPeriodDaysMap.get(uid) || new Set();
    const { currentStreak, longestStreak } = computeStreaks(allDays);

    let easySolved = 0;
    let mediumSolved = 0;
    let hardSolved = 0;
    let points = 0;

    for (const item of solvedMap.values()) {
      if (cutoffMs !== null && item.solvedAtMs < cutoffMs) continue;
      if (item.difficulty === 'easy') {
        easySolved += 1;
        points += POINTS_BY_DIFFICULTY.easy;
      } else if (item.difficulty === 'hard') {
        hardSolved += 1;
        points += POINTS_BY_DIFFICULTY.hard;
      } else {
        mediumSolved += 1;
        points += POINTS_BY_DIFFICULTY.medium;
      }
    }

    const problemsSolved = easySolved + mediumSolved + hardSolved;
    const activeDays = periodDays.size;
    const username = buildPublicUsername(u, userPlatformsMap.get(uid));

    return {
      userId: uid,
      name: u.name || 'CodeFolio User',
      username,
      avatar: u.avatar || null,
      problemsSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      points,
      currentStreak,
      longestStreak,
      activeDays,
      joinedAt: u.createdAt || null,
    };
  });

  // Fair, deterministic multi-factor sort
  entries.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.problemsSolved !== a.problemsSolved) return b.problemsSolved - a.problemsSolved;
    if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
    if (b.activeDays !== a.activeDays) return b.activeDays - a.activeDays;
    const aJoin = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const bJoin = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    if (aJoin !== bJoin) return aJoin - bJoin;
    return a.name.localeCompare(b.name);
  });

  // Assign competition ranks (exact ties share the same rank: 1, 2, 2, 4...)
  const ranked = entries.map((entry) => ({ ...entry, rank: 1 }));
  for (let i = 1; i < ranked.length; i++) {
    const prev = ranked[i - 1];
    const curr = ranked[i];
    const isTie =
      prev.points === curr.points &&
      prev.problemsSolved === curr.problemsSolved &&
      prev.currentStreak === curr.currentStreak &&
      prev.activeDays === curr.activeDays;
    curr.rank = isTie ? prev.rank : i + 1;
  }

  leaderboardCache.set(safePeriod, { entries: ranked, timestamp: Date.now() });
  return ranked;
}

function invalidateLeaderboardCache() {
  leaderboardCache.clear();
}

/**
 * @route   GET /api/leaderboard
 * @desc    Ranked leaderboard of registered users with period filters, search, and pagination
 * @access  Private
 */
const getLeaderboard = async (req, res, next) => {
  try {
    const rawPeriod = String(req.query.period || 'global').toLowerCase().trim();
    const period = VALID_PERIODS.has(rawPeriod) ? rawPeriod : 'global';
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const currentUserId = req.user._id.toString();
    const allRanked = await computeLeaderboard(period);

    const topThree = allRanked.slice(0, 3);
    const currentUserEntry = allRanked.find((e) => e.userId === currentUserId) || null;

    const filtered = search
      ? allRanked.filter(
          (e) =>
            e.name.toLowerCase().includes(search) ||
            e.username.toLowerCase().includes(search)
        )
      : allRanked;

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * limit;
    const rankings = filtered.slice(startIdx, startIdx + limit);

    return res.status(200).json({
      success: true,
      data: {
        period,
        scoringRules: POINTS_BY_DIFFICULTY,
        totalUsers: allRanked.length,
        totalMatching: total,
        page: safePage,
        limit,
        totalPages,
        topThree,
        currentUser: currentUserEntry,
        rankings,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/leaderboard/users/:userId
 * @desc    Public coding profile statistics for a leaderboard user (never exposes email or private notes)
 * @access  Private
 */
const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID' });
    }

    const user = await User.findById(userId)
      .select('name email avatar createdAt connectedPlatforms isDemo isTest accountType')
      .lean();
    if (!user || !isGenuineRegisteredUser(user)) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const [globalBoard, weeklyBoard, monthlyBoard, conns, statDocs, recentSolvedAttempts, heatmapAgg] =
      await Promise.all([
        computeLeaderboard('global'),
        computeLeaderboard('weekly'),
        computeLeaderboard('monthly'),
        ConnectedPlatform.find({ userId: user._id, connectionStatus: { $in: ['connected', 'sync_failed'] } })
          .select('platform username profileUrl connectionStatus lastSyncedAt')
          .lean(),
        PlatformStatistics.find({ userId: user._id })
          .select('platform totalSolved easySolved mediumSolved hardSolved rating maxRating rank contestsParticipated')
          .lean(),
        Attempt.find({ userId: user._id, status: 'solved' })
          .populate('problemId', 'title platform difficulty link')
          .sort({ attemptedAt: -1 })
          .limit(30)
          .lean(),
        Attempt.aggregate([
          { $match: { userId: user._id, attemptedAt: { $exists: true, $ne: null } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$attemptedAt', onNull: '' } },
              count: { $sum: 1 },
            },
          },
          { $match: { _id: { $ne: '' } } },
          { $sort: { _id: 1 } },
          { $project: { _id: 0, date: '$_id', count: 1 } },
        ]),
      ]);

    const uid = user._id.toString();
    const globalEntry = globalBoard.find((e) => e.userId === uid);
    const weeklyEntry = weeklyBoard.find((e) => e.userId === uid);
    const monthlyEntry = monthlyBoard.find((e) => e.userId === uid);

    // Deduplicate recent solved problems list (public title/platform/difficulty/link only — zero notes)
    const seenRecent = new Set();
    const recentProblems = [];
    for (const att of recentSolvedAttempts) {
      const p = att.problemId;
      if (!p) continue;
      const key = p._id.toString();
      if (seenRecent.has(key)) continue;
      seenRecent.add(key);
      recentProblems.push({
        id: key,
        title: p.title,
        platform: p.platform,
        difficulty: p.difficulty,
        link: p.link,
        solvedAt: att.attemptedAt,
      });
      if (recentProblems.length >= 10) break;
    }

    const statMap = new Map(statDocs.map((s) => [s.platform, s]));
    const platforms = conns.map((c) => {
      const st = statMap.get(c.platform);
      return {
        platform: c.platform,
        username: c.username,
        profileUrl: c.profileUrl,
        totalSolved: st?.totalSolved ?? null,
        rating: st?.rating ?? null,
        rank: st?.rank ?? null,
        contestsParticipated: st?.contestsParticipated ?? 0,
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        userId: uid,
        name: user.name,
        username: globalEntry?.username || user.name,
        avatar: user.avatar || null,
        joinedAt: user.createdAt || null,
        ranks: {
          global: globalEntry?.rank ?? null,
          weekly: weeklyEntry?.rank ?? null,
          monthly: monthlyEntry?.rank ?? null,
          totalUsers: globalBoard.length,
        },
        stats: {
          points: globalEntry?.points ?? 0,
          weeklyPoints: weeklyEntry?.points ?? 0,
          monthlyPoints: monthlyEntry?.points ?? 0,
          problemsSolved: globalEntry?.problemsSolved ?? 0,
          easySolved: globalEntry?.easySolved ?? 0,
          mediumSolved: globalEntry?.mediumSolved ?? 0,
          hardSolved: globalEntry?.hardSolved ?? 0,
          currentStreak: globalEntry?.currentStreak ?? 0,
          longestStreak: globalEntry?.longestStreak ?? 0,
          activeDays: globalEntry?.activeDays ?? 0,
        },
        platforms,
        recentProblems,
        activityHeatmap: heatmapAgg,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getLeaderboard,
  getPublicProfile,
  computeLeaderboard,
  invalidateLeaderboardCache,
  isGenuineRegisteredUser,
  REAL_USER_QUERY,
  POINTS_BY_DIFFICULTY,
};
