const User = require('../models/User');
const Problem = require('../models/Problem');
const Attempt = require('../models/Attempt');
const ConnectedPlatform = require('../models/ConnectedPlatform');
const PlatformStatistics = require('../models/PlatformStatistics');
const PlatformSyncLog = require('../models/PlatformSyncLog');
const leetcodeAdapter = require('../services/platformAdapters/leetcodeAdapter');
const codeforcesAdapter = require('../services/platformAdapters/codeforcesAdapter');
const gfgAdapter = require('../services/platformAdapters/gfgAdapter');
const codechefAdapter = require('../services/platformAdapters/codechefAdapter');
const { getProfileUrl, runPlatformDiscovery, PLATFORM_CATALOG } = require('../services/platformDiscoveryService');

const SUPPORTED_PLATFORMS = ['leetcode', 'codeforces', 'gfg', 'codechef'];

const ADAPTERS = {
  leetcode: leetcodeAdapter,
  codeforces: codeforcesAdapter,
  gfg: gfgAdapter,
  codechef: codechefAdapter,
};

function normalizeTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/^\d+[\.\-\s]+/, '')
    .replace(/[^a-z0-9]/g, '');
}

function buildExternalId(platform, item) {
  if (item.rawSlug) return `${platform}:${String(item.rawSlug).toLowerCase()}`;
  if (item.link) return `${platform}:${String(item.link).toLowerCase().replace(/\/+$/, '')}`;
  return `${platform}:${normalizeTitle(item.title)}`;
}

function extractCleanHandle(platform, input) {
  if (!input) return '';
  let str = String(input).trim().replace(/^["']|["']$/g, '').trim();

  if (str.includes('http://') || str.includes('https://') || str.includes('/') || str.includes('.com') || str.includes('.org')) {
    try {
      const urlStr = str.startsWith('http') ? str : `https://${str}`;
      const url = new URL(urlStr);
      const segments = url.pathname.split('/').filter(Boolean);

      if (platform === 'leetcode') {
        if (segments[0] === 'u' && segments[1]) return segments[1].replace(/[^a-zA-Z0-9_-]/g, '');
        if (segments[0]) return segments[0].replace(/[^a-zA-Z0-9_-]/g, '');
      } else if (platform === 'codeforces') {
        if (segments[0] === 'profile' && segments[1]) return segments[1].replace(/[^a-zA-Z0-9_.-]/g, '');
        if (segments[0]) return segments[0].replace(/[^a-zA-Z0-9_.-]/g, '');
      } else if (platform === 'gfg') {
        if ((segments[0] === 'user' || segments[0] === 'profile') && segments[1]) return segments[1].replace(/[^a-zA-Z0-9_.-]/g, '');
        if (segments[0]) return segments[0].replace(/[^a-zA-Z0-9_.-]/g, '');
      } else if (platform === 'codechef') {
        if (segments[0] === 'users' && segments[1]) return segments[1].replace(/[^a-zA-Z0-9_.-]/g, '');
        if (segments[0]) return segments[0].replace(/[^a-zA-Z0-9_.-]/g, '');
      }
    } catch {
      const parts = str.split('/').filter(Boolean);
      if (parts.length > 0) return parts[parts.length - 1].replace(/^@+/, '');
    }
  }

  return str.replace(/^@+/, '').replace(/\/+$/, '').trim();
}

function mapStatsToNormalized(stats = {}, prev = null) {
  // Trust explicit numeric values returned by verified adapters (including 0),
  // and only fall back to `prev` when a field was not reported (undefined).
  const hasExplicitTotal = typeof stats.totalSolved === 'number' && Number.isFinite(stats.totalSolved);
  const totalSolved = hasExplicitTotal
    ? Math.max(0, Math.floor(stats.totalSolved))
    : (stats.totalSolved === null ? null : (prev?.totalSolved ?? null));

  const hasExplicitEasy = typeof stats.easy === 'number' && Number.isFinite(stats.easy);
  const hasExplicitMedium = typeof stats.medium === 'number' && Number.isFinite(stats.medium);
  const hasExplicitHard = typeof stats.hard === 'number' && Number.isFinite(stats.hard);
  const hasExplicitContests = typeof stats.contestsParticipated === 'number' && Number.isFinite(stats.contestsParticipated);

  const rating = stats.rating !== undefined
    ? (typeof stats.rating === 'number' && Number.isFinite(stats.rating) ? stats.rating : null)
    : (prev?.rating ?? null);

  const maxRating = stats.maxRating !== undefined
    ? (typeof stats.maxRating === 'number' && Number.isFinite(stats.maxRating) ? stats.maxRating : null)
    : (prev?.maxRating ?? null);

  const rank = stats.rank !== undefined
    ? (stats.rank || null)
    : (stats.stars !== undefined ? (stats.stars || null) : (prev?.rank ?? null));

  return {
    totalSolved,
    easySolved: hasExplicitEasy ? Math.max(0, Math.floor(stats.easy)) : (prev?.easySolved ?? 0),
    mediumSolved: hasExplicitMedium ? Math.max(0, Math.floor(stats.medium)) : (prev?.mediumSolved ?? 0),
    hardSolved: hasExplicitHard ? Math.max(0, Math.floor(stats.hard)) : (prev?.hardSolved ?? 0),
    rating,
    maxRating,
    rank,
    contestsParticipated: hasExplicitContests ? Math.max(0, Math.floor(stats.contestsParticipated)) : (prev?.contestsParticipated ?? 0),
    rawStatistics: Object.keys(stats).length > 0 ? stats : (prev?.rawStatistics || {}),
  };
}

/**
 * Helper: ensure normalized ConnectedPlatform docs exist if user already has legacy User.connectedPlatforms
 */
async function syncLegacyConnections(user) {
  if (!user?.connectedPlatforms) return;
  for (const p of SUPPORTED_PLATFORMS) {
    const leg = user.connectedPlatforms[p];
    if (!leg || !leg.isConnected || !leg.handle) continue;
    const existing = await ConnectedPlatform.findOne({ userId: user._id, platform: p });
    if (!existing) {
      const cp = await ConnectedPlatform.create({
        userId: user._id,
        platform: p,
        username: leg.handle,
        profileUrl: getProfileUrl(p, leg.handle),
        connectionStatus: 'connected',
        verificationMethod: 'public_handle',
        autoDiscoverySupported: false,
        verifiedAt: leg.lastSyncedAt || new Date(),
        lastSyncedAt: leg.lastSyncedAt || null,
        totalSynced: leg.totalSynced || 0,
      });
      await PlatformStatistics.findOneAndUpdate(
        { connectedPlatformId: cp._id },
        {
          $set: {
            userId: user._id,
            platform: p,
            ...mapStatsToNormalized(leg.stats || {}),
          },
        },
        { upsert: true }
      );
    }
  }
}

/**
 * @route   GET /api/sync/discovery
 * @desc    Honest automatic discovery report + onboarding completion state
 * @access  Private
 */
const getDiscoveryStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await syncLegacyConnections(user);
    const connections = await ConnectedPlatform.find({ userId: user._id }).lean();
    const discovery = runPlatformDiscovery(connections);

    return res.status(200).json({
      success: true,
      data: {
        onboardingCompleted: Boolean(user.onboardingCompleted),
        onboardingSkippedAt: user.onboardingSkippedAt || null,
        googleVerified: Boolean(user.googleId),
        platforms: discovery,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/sync/onboarding/complete
 * @desc    Mark platform onboarding as completed or skipped for the authenticated user
 * @access  Private
 */
const completeOnboarding = async (req, res, next) => {
  try {
    const skipped = Boolean(req.body?.skipped);
    const update = {
      onboardingCompleted: true,
      ...(skipped ? { onboardingSkippedAt: new Date() } : {}),
    };
    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    return res.status(200).json({
      success: true,
      data: {
        onboardingCompleted: true,
        onboardingSkippedAt: user.onboardingSkippedAt || null,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/sync/status
 * @desc    Backward-compatible platform status endpoint enriched with ConnectedPlatform + PlatformStatistics
 * @access  Private
 */
const getSyncStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await syncLegacyConnections(user);

    const [conns, statDocs] = await Promise.all([
      ConnectedPlatform.find({ userId: user._id }).lean(),
      PlatformStatistics.find({ userId: user._id }).lean(),
    ]);

    const connMap = new Map(conns.map((c) => [c.platform, c]));
    const statMap = new Map(statDocs.map((s) => [s.platform, s]));

    const result = {};
    for (const p of SUPPORTED_PLATFORMS) {
      const c = connMap.get(p);
      const st = statMap.get(p);
      const leg = user.connectedPlatforms?.[p] || {};
      const isConnected = c
        ? c.connectionStatus !== 'not_connected' && c.connectionStatus !== 'manual_connection_required'
        : Boolean(leg.isConnected);

      result[p] = {
        handle: c?.username || leg.handle || null,
        profileUrl: c?.profileUrl || (leg.handle ? getProfileUrl(p, leg.handle) : ''),
        isConnected,
        connectionStatus: c?.connectionStatus || (isConnected ? 'connected' : 'manual_connection_required'),
        autoDiscoverySupported: false,
        lastSyncedAt: c?.lastSyncedAt || leg.lastSyncedAt || null,
        verifiedAt: c?.verifiedAt || null,
        lastError: c?.lastError || '',
        totalSynced: c?.totalSynced ?? leg.totalSynced ?? 0,
        stats: {
          ...(leg.stats || {}),
          ...(st?.rawStatistics || {}),
          totalSolved: st?.totalSolved ?? leg.stats?.totalSolved ?? null,
          easy: st?.easySolved ?? leg.stats?.easy ?? 0,
          medium: st?.mediumSolved ?? leg.stats?.medium ?? 0,
          hard: st?.hardSolved ?? leg.stats?.hard ?? 0,
          rating: st?.rating ?? leg.stats?.rating ?? null,
          maxRating: st?.maxRating ?? leg.stats?.maxRating ?? null,
          rank: st?.rank ?? leg.stats?.rank ?? null,
          contestsParticipated: st?.contestsParticipated ?? 0,
        },
      };
    }

    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

/**
 * Core internal helper: sync a single platform with log tracking & non-destructive stat updates
 */
async function performPlatformSync(userId, platform) {
  const adapter = ADAPTERS[platform];
  if (!adapter) throw new Error(`Unsupported platform: ${platform}`);

  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  await syncLegacyConnections(user);
  let conn = await ConnectedPlatform.findOne({ userId, platform });
  if (!conn || conn.connectionStatus === 'not_connected' || !conn.username) {
    throw new Error(`${platform.toUpperCase()} is not connected. Please connect your handle first.`);
  }

  // Create sync log and mark status = syncing
  conn.connectionStatus = 'syncing';
  conn.lastError = '';
  await conn.save();

  const log = await PlatformSyncLog.create({
    connectedPlatformId: conn._id,
    userId,
    platform,
    syncStatus: 'syncing',
    startedAt: new Date(),
  });

  try {
    const fetchResult = await adapter.fetchSolvedProblems(conn.username);
    if (!fetchResult.success) {
      throw new Error(fetchResult.error || `Failed to fetch data from ${platform}`);
    }

    // Deduplicate strictly using externalId, link, and normalized title
    const existingProblems = await Problem.find({ userId }).select('title link platform externalId').lean();
    const extIdSet = new Set(existingProblems.map((p) => p.externalId).filter(Boolean));
    const linkSet = new Set(existingProblems.map((p) => String(p.link || '').toLowerCase().replace(/\/+$/, '').trim()).filter(Boolean));
    const titleSet = new Set(existingProblems.map((p) => normalizeTitle(p.title)));

    let syncedCount = 0;
    let skippedDuplicates = 0;

    for (const item of fetchResult.problems || []) {
      const extId = buildExternalId(platform, item);
      const normLink = String(item.link || '').toLowerCase().replace(/\/+$/, '').trim();
      const normTitle = normalizeTitle(item.title);

      if (extIdSet.has(extId) || (normLink && linkSet.has(normLink)) || titleSet.has(normTitle)) {
        skippedDuplicates++;
        continue;
      }

      const newProblem = await Problem.create({
        userId,
        title: item.title,
        platform: item.platform || platform,
        link: item.link,
        externalId: extId,
        difficulty: item.difficulty || 'medium',
        topics: item.topics || [],
        createdAt: item.submittedAt || new Date(),
      });

      await Attempt.create({
        problemId: newProblem._id,
        userId,
        status: 'solved',
        attemptedAt: item.submittedAt || new Date(),
        notes: `Synced from ${platform.toUpperCase()}`,
      });

      extIdSet.add(extId);
      if (normLink) linkSet.add(normLink);
      titleSet.add(normTitle);
      syncedCount++;
    }

    // Update PlatformStatistics non-destructively
    const prevStats = await PlatformStatistics.findOne({ connectedPlatformId: conn._id }).lean();
    const mergedStats = mapStatsToNormalized(fetchResult.stats || {}, prevStats);

    await PlatformStatistics.findOneAndUpdate(
      { connectedPlatformId: conn._id },
      { $set: { userId, platform, ...mergedStats } },
      { upsert: true, new: true }
    );

    // Update ConnectedPlatform
    conn.connectionStatus = 'connected';
    conn.lastSyncedAt = new Date();
    conn.lastError = '';
    conn.totalSynced = (conn.totalSynced || 0) + syncedCount;
    await conn.save();

    // Update legacy User.connectedPlatforms for backward compatibility
    if (!user.connectedPlatforms) user.connectedPlatforms = {};
    user.connectedPlatforms[platform] = {
      handle: conn.username,
      isConnected: true,
      lastSyncedAt: conn.lastSyncedAt,
      totalSynced: conn.totalSynced,
      stats: {
        ...(user.connectedPlatforms[platform]?.stats || {}),
        ...(fetchResult.stats || {}),
        totalSolved: mergedStats.totalSolved,
        easy: mergedStats.easySolved,
        medium: mergedStats.mediumSolved,
        hard: mergedStats.hardSolved,
        rating: mergedStats.rating,
        maxRating: mergedStats.maxRating,
        rank: mergedStats.rank,
      },
    };
    user.markModified('connectedPlatforms');
    await user.save();

    // Close sync log
    log.syncStatus = 'success';
    log.syncedCount = syncedCount;
    log.skippedDuplicates = skippedDuplicates;
    log.completedAt = new Date();
    await log.save();

    return {
      platform,
      syncedCount,
      skippedDuplicates,
      totalFetched: (fetchResult.problems || []).length,
      stats: mergedStats,
      lastSyncedAt: conn.lastSyncedAt,
    };
  } catch (err) {
    // Never overwrite existing PlatformStatistics on failure
    conn.connectionStatus = 'sync_failed';
    conn.lastError = err.message || 'Synchronization failed';
    await conn.save();

    log.syncStatus = 'failed';
    log.errorMessage = err.message || 'Synchronization failed';
    log.completedAt = new Date();
    await log.save();

    throw err;
  }
}

/**
 * @route   POST /api/sync/connect
 * @desc    Verify and connect a public platform handle, then immediately sync
 */
const connectPlatform = async (req, res, next) => {
  try {
    const { platform, handle } = req.body;
    const cleanPlatform = String(platform || '').toLowerCase().trim();
    const cleanHandle = extractCleanHandle(cleanPlatform, handle);

    if (!SUPPORTED_PLATFORMS.includes(cleanPlatform)) {
      return res.status(400).json({
        success: false,
        message: `Platform '${cleanPlatform}' is not supported. Supported: ${SUPPORTED_PLATFORMS.join(', ')}`,
      });
    }

    if (!cleanHandle || cleanHandle.length > 80 || /\s/.test(cleanHandle)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid public username or profile URL.',
      });
    }

    const adapter = ADAPTERS[cleanPlatform];
    const verification = await adapter.verifyUser(cleanHandle);

    if (!verification.isValid) {
      return res.status(400).json({
        success: false,
        message: verification.error || `Unable to verify ${cleanPlatform} account '${cleanHandle}'`,
      });
    }

    const verifiedUsername = verification.username || cleanHandle;
    const profileUrl = verification.profileUrl || getProfileUrl(cleanPlatform, verifiedUsername);
    const now = new Date();

    const existingConn = await ConnectedPlatform.findOne({ userId: req.user._id, platform: cleanPlatform }).lean();
    const isDifferentAccount =
      !existingConn ||
      !existingConn.username ||
      existingConn.username.toLowerCase() !== verifiedUsername.toLowerCase();

    const conn = await ConnectedPlatform.findOneAndUpdate(
      { userId: req.user._id, platform: cleanPlatform },
      {
        $set: {
          username: verifiedUsername,
          profileUrl,
          connectionStatus: 'connected',
          verificationMethod: 'public_handle',
          autoDiscoverySupported: false,
          verifiedAt: now,
          lastError: '',
          ...(isDifferentAccount ? { totalSynced: 0, lastSyncedAt: null } : {}),
        },
        $setOnInsert: { userId: req.user._id, platform: cleanPlatform },
      },
      { upsert: true, new: true }
    );

    // Never carry over a previous account's statistics when the connected handle changes
    const prevStats = isDifferentAccount
      ? null
      : await PlatformStatistics.findOne({ connectedPlatformId: conn._id }).lean();
    const normStats = mapStatsToNormalized(verification.stats || {}, prevStats);
    await PlatformStatistics.findOneAndUpdate(
      { connectedPlatformId: conn._id },
      { $set: { userId: req.user._id, platform: cleanPlatform, ...normStats } },
      { upsert: true, new: true }
    );

    // Sync legacy User.connectedPlatforms
    const user = await User.findById(req.user._id);
    if (user) {
      if (!user.connectedPlatforms) user.connectedPlatforms = {};
      user.connectedPlatforms[cleanPlatform] = {
        handle: verifiedUsername,
        isConnected: true,
        lastSyncedAt: user.connectedPlatforms[cleanPlatform]?.lastSyncedAt || null,
        totalSynced: user.connectedPlatforms[cleanPlatform]?.totalSynced || 0,
        stats: verification.stats || {},
      };
      user.markModified('connectedPlatforms');
      await user.save();
    }

    // Trigger immediate initial synchronization (non-fatal if rate-limited right after verify)
    let syncSummary = null;
    try {
      syncSummary = await performPlatformSync(req.user._id, cleanPlatform);
    } catch (syncErr) {
      syncSummary = { error: syncErr.message };
    }

    const updatedConn = await ConnectedPlatform.findById(conn._id).lean();
    return res.status(200).json({
      success: true,
      message: `Connected ${PLATFORM_CATALOG[cleanPlatform].displayName} account '${verifiedUsername}'`,
      data: {
        ...updatedConn,
        handle: updatedConn.username,
        isConnected: true,
        stats: verification.stats || {},
        initialSync: syncSummary,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/sync/disconnect
 * @desc    Disconnect / unlink a platform account (preserves historical synced problems)
 */
const disconnectPlatform = async (req, res, next) => {
  try {
    const cleanPlatform = String(req.body?.platform || '').toLowerCase().trim();
    if (!SUPPORTED_PLATFORMS.includes(cleanPlatform)) {
      return res.status(400).json({ success: false, message: `Invalid platform '${cleanPlatform}'` });
    }

    await ConnectedPlatform.findOneAndUpdate(
      { userId: req.user._id, platform: cleanPlatform },
      { $set: { connectionStatus: 'not_connected', lastError: '' } }
    );

    const user = await User.findById(req.user._id);
    if (user?.connectedPlatforms?.[cleanPlatform]) {
      user.connectedPlatforms[cleanPlatform].isConnected = false;
      user.markModified('connectedPlatforms');
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: `Disconnected ${cleanPlatform.toUpperCase()} account`,
      data: { isConnected: false, connectionStatus: 'not_connected' },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   GET /api/sync/combined-stats
 * @desc    Unified deduplicated competitive programming dashboard statistics
 * @access  Private
 */
const getCombinedStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await syncLegacyConnections(user);

    const [conns, statDocs, syncLogs, problems, solvedAttempts] = await Promise.all([
      ConnectedPlatform.find({ userId }).lean(),
      PlatformStatistics.find({ userId }).lean(),
      PlatformSyncLog.find({ userId }).sort({ startedAt: -1 }).limit(10).lean(),
      Problem.find({ userId }).select('title platform link externalId difficulty topics createdAt').lean(),
      Attempt.find({ userId, status: 'solved' }).populate('problemId', 'title platform link difficulty').sort({ attemptedAt: -1 }).lean(),
    ]);

    const connMap = new Map(conns.map((c) => [c.platform, c]));
    const statMap = new Map(statDocs.map((s) => [s.platform, s]));

    // Deduplicate solved problems strictly using externalId / platform+link / normalized title
    const uniqueSolvedKeys = new Set();
    for (const att of solvedAttempts) {
      const p = att.problemId;
      if (!p) continue;
      const key = p.externalId || (p.link ? `${p.platform}:${String(p.link).toLowerCase().replace(/\/+$/, '')}` : `${p.platform}:${normalizeTitle(p.title)}`);
      uniqueSolvedKeys.add(key);
    }

    // Build platform-wise breakdown preserving original raw stats
    const platforms = SUPPORTED_PLATFORMS.map((p) => {
      const meta = PLATFORM_CATALOG[p];
      const c = connMap.get(p);
      const st = statMap.get(p);
      const isConnected = Boolean(c && c.connectionStatus !== 'not_connected' && c.connectionStatus !== 'manual_connection_required');
      return {
        platform: p,
        displayName: meta.displayName,
        autoDiscoverySupported: meta.autoDiscoverySupported,
        apiType: meta.apiType,
        apiCapability: meta.apiCapability,
        limitations: meta.limitations,
        placeholder: meta.placeholder,
        isConnected,
        connectionStatus: c?.connectionStatus || 'manual_connection_required',
        username: isConnected ? c.username : null,
        profileUrl: isConnected ? c.profileUrl || meta.buildProfileUrl(c.username) : '',
        verifiedAt: c?.verifiedAt || null,
        lastSyncedAt: c?.lastSyncedAt || null,
        lastError: c?.lastError || '',
        totalSynced: c?.totalSynced || 0,
        stats: {
          totalSolved: st?.totalSolved ?? null,
          easySolved: st?.easySolved ?? 0,
          mediumSolved: st?.mediumSolved ?? 0,
          hardSolved: st?.hardSolved ?? 0,
          rating: st?.rating ?? null,
          maxRating: st?.maxRating ?? null,
          rank: st?.rank ?? null,
          contestsParticipated: st?.contestsParticipated ?? 0,
        },
      };
    });

    // Build 120-day activity heatmap from real Attempt dates
    const dayCounts = new Map();
    for (const att of solvedAttempts) {
      if (!att.attemptedAt) continue;
      const iso = new Date(att.attemptedAt).toISOString().slice(0, 10);
      dayCounts.set(iso, (dayCounts.get(iso) || 0) + 1);
    }
    const activityHeatmap = Array.from(dayCounts.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const recentSubmissions = solvedAttempts
      .filter((a) => a.problemId)
      .slice(0, 10)
      .map((a) => ({
        id: a._id.toString(),
        title: a.problemId.title,
        platform: a.problemId.platform,
        difficulty: a.problemId.difficulty,
        link: a.problemId.link,
        attemptedAt: a.attemptedAt,
      }));

    return res.status(200).json({
      success: true,
      data: {
        totalConnectedPlatforms: platforms.filter((p) => p.isConnected).length,
        totalUniqueProblemsSolved: uniqueSolvedKeys.size,
        totalCatalogedProblems: problems.length,
        // Note: platform profile totals are NOT blindly summed across platforms to avoid double-counting duplicates
        platforms,
        recentSubmissions,
        recentSyncLogs: syncLogs.map((l) => ({
          id: l._id.toString(),
          platform: l.platform,
          syncStatus: l.syncStatus,
          syncedCount: l.syncedCount,
          skippedDuplicates: l.skippedDuplicates,
          errorMessage: l.errorMessage,
          startedAt: l.startedAt,
          completedAt: l.completedAt,
        })),
        activityHeatmap,
        onboardingCompleted: Boolean(user.onboardingCompleted),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/sync/:platform
 */
const syncPlatform = async (req, res) => {
  try {
    const cleanPlatform = String(req.params.platform || '').toLowerCase().trim();
    if (!SUPPORTED_PLATFORMS.includes(cleanPlatform)) {
      return res.status(400).json({
        success: false,
        message: `Platform '${cleanPlatform}' is not supported. Supported: ${SUPPORTED_PLATFORMS.join(', ')}`,
      });
    }

    const result = await performPlatformSync(req.user._id, cleanPlatform);
    return res.status(200).json({
      success: true,
      message: `Synced ${result.syncedCount} new problem${result.syncedCount === 1 ? '' : 's'} from ${cleanPlatform.toUpperCase()} (${result.skippedDuplicates} duplicates skipped).`,
      data: result,
    });
  } catch (err) {
    return res.status(err.message.includes('not connected') ? 400 : 502).json({
      success: false,
      message: err.message,
    });
  }
};

/**
 * @route   POST /api/sync/all
 */
const syncAllPlatforms = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    await syncLegacyConnections(user);
    const activeConns = await ConnectedPlatform.find({
      userId: req.user._id,
      connectionStatus: { $in: ['connected', 'sync_failed'] },
      username: { $ne: '' },
    }).lean();

    if (activeConns.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No platforms are currently connected. Please connect an account first.',
      });
    }

    const results = [];
    const errors = [];

    for (const c of activeConns) {
      try {
        results.push(await performPlatformSync(req.user._id, c.platform));
      } catch (err) {
        errors.push({ platform: c.platform, error: err.message });
      }
    }

    const totalSynced = results.reduce((acc, curr) => acc + curr.syncedCount, 0);
    const totalSkipped = results.reduce((acc, curr) => acc + curr.skippedDuplicates, 0);

    return res.status(200).json({
      success: true,
      message: `Sync completed: ${totalSynced} new problems added across ${results.length} platform(s) (${totalSkipped} duplicates skipped).`,
      data: { totalSynced, totalSkipped, results, errors },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @route   POST /api/sync/batch-import
 */
const batchImportProblems = async (req, res, next) => {
  try {
    const { platform = 'leetcode', items = [] } = req.body;
    const userId = req.user._id;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of problem links or slugs' });
    }

    const adapter = ADAPTERS[platform];
    if (!adapter || !adapter.fetchProblemsBySlugs) {
      return res.status(400).json({ success: false, message: 'Batch import is currently supported for LeetCode' });
    }

    const fetchedProblems = await adapter.fetchProblemsBySlugs(items);
    const existingProblems = await Problem.find({ userId }).select('title link platform externalId').lean();
    const extIdSet = new Set(existingProblems.map((p) => p.externalId).filter(Boolean));
    const linkSet = new Set(existingProblems.map((p) => String(p.link || '').toLowerCase().replace(/\/+$/, '').trim()).filter(Boolean));
    const titleSet = new Set(existingProblems.map((p) => normalizeTitle(p.title)));

    let importedCount = 0;
    let skippedDuplicates = 0;

    for (const item of fetchedProblems) {
      const extId = buildExternalId(platform, item);
      const normLink = String(item.link || '').toLowerCase().replace(/\/+$/, '').trim();
      const normTitle = normalizeTitle(item.title);

      if (extIdSet.has(extId) || (normLink && linkSet.has(normLink)) || titleSet.has(normTitle)) {
        skippedDuplicates++;
        continue;
      }

      const newProblem = await Problem.create({
        userId,
        title: item.title,
        platform: item.platform,
        link: item.link,
        externalId: extId,
        difficulty: item.difficulty,
        topics: item.topics || [],
        createdAt: item.submittedAt || new Date(),
      });

      await Attempt.create({
        problemId: newProblem._id,
        userId,
        status: 'solved',
        attemptedAt: item.submittedAt || new Date(),
        notes: `Batch imported from ${platform.toUpperCase()}`,
      });

      extIdSet.add(extId);
      if (normLink) linkSet.add(normLink);
      titleSet.add(normTitle);
      importedCount++;
    }

    const conn = await ConnectedPlatform.findOneAndUpdate(
      { userId, platform },
      { $inc: { totalSynced: importedCount } },
      { new: true }
    );

    const user = await User.findById(userId);
    if (user?.connectedPlatforms?.[platform]) {
      user.connectedPlatforms[platform].totalSynced = (user.connectedPlatforms[platform].totalSynced || 0) + importedCount;
      user.markModified('connectedPlatforms');
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: `Batch imported ${importedCount} problems (${skippedDuplicates} duplicates skipped).`,
      data: {
        importedCount,
        skippedDuplicates,
        totalCataloged: conn?.totalSynced ?? user?.connectedPlatforms?.[platform]?.totalSynced ?? 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getDiscoveryStatus,
  completeOnboarding,
  getSyncStatus,
  getCombinedStats,
  connectPlatform,
  disconnectPlatform,
  syncPlatform,
  syncAllPlatforms,
  batchImportProblems,
  performPlatformSync,
};
