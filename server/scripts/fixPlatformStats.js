/**
 * Safe audit and repair script for GeeksforGeeks & CodeChef connected platform records.
 *
 * Usage (from server/):
 *   node scripts/fixPlatformStats.js                                       # Dry-run audit only
 *   node scripts/fixPlatformStats.js --apply                               # Re-sync stored handles & update stats
 *   node scripts/fixPlatformStats.js --apply --fix-gfg=koushik369mondal --email=you@example.com
 *
 * Notes:
 * - Never deletes valid user problem/attempt history.
 * - Flags any GFG account corrupted to '__mahakaal__' (from the old mentor-handle regex bug).
 * - Never substitutes a different username unless explicitly specified with --fix-gfg + --email.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const ConnectedPlatform = require('../src/models/ConnectedPlatform');
const PlatformStatistics = require('../src/models/PlatformStatistics');
const gfgAdapter = require('../src/services/platformAdapters/gfgAdapter');
const codechefAdapter = require('../src/services/platformAdapters/codechefAdapter');
const { getProfileUrl } = require('../src/services/platformDiscoveryService');

const args = process.argv.slice(2);
const APPLY = args.includes('--apply');
const fixGfgArg = args.find((a) => a.startsWith('--fix-gfg='));
const emailArg = args.find((a) => a.startsWith('--email='));
const FIX_GFG_HANDLE = fixGfgArg ? fixGfgArg.split('=')[1].trim() : null;
const TARGET_EMAIL = emailArg ? emailArg.split('=')[1].trim().toLowerCase() : null;

const ADAPTERS = { gfg: gfgAdapter, codechef: codechefAdapter };

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in server/.env');
  }

  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
  console.log(`Connected to MongoDB. Mode: ${APPLY ? 'APPLY' : 'DRY-RUN'}\n`);

  const userQuery = TARGET_EMAIL ? { email: TARGET_EMAIL } : {};
  const users = await User.find(userQuery).select('email name connectedPlatforms').lean();
  const userMap = new Map(users.map((u) => [u._id.toString(), u]));
  const userIds = users.map((u) => u._id);

  const conns = await ConnectedPlatform.find({
    userId: { $in: userIds },
    platform: { $in: ['gfg', 'codechef'] },
  });

  if (conns.length === 0) {
    console.log('No GFG or CodeChef ConnectedPlatform records found.');
  }

  for (const conn of conns) {
    const owner = userMap.get(conn.userId.toString());
    const prevStats = await PlatformStatistics.findOne({ connectedPlatformId: conn._id }).lean();
    let targetHandle = conn.username;

    if (conn.platform === 'gfg' && conn.username === '__mahakaal__') {
      console.log(`⚠️  CORRUPTED GFG HANDLE DETECTED for ${owner?.email}: stored '__mahakaal__' (Abhishek Prasad, 276 solved)!`);
    }

    if (conn.platform === 'gfg' && FIX_GFG_HANDLE && TARGET_EMAIL && owner?.email === TARGET_EMAIL) {
      console.log(`→ Replacing GFG username '${conn.username}' with '${FIX_GFG_HANDLE}' for ${owner.email}`);
      targetHandle = FIX_GFG_HANDLE;
    }

    const adapter = ADAPTERS[conn.platform];
    adapter.clearCache(targetHandle);
    const verification = await adapter.verifyUser(targetHandle);

    console.log(`\n[${conn.platform.toUpperCase()}] User: ${owner?.email || conn.userId}`);
    console.log(`  Stored handle:   ${conn.username}`);
    console.log(`  Stored stats:    totalSolved=${prevStats?.totalSolved}, rating=${prevStats?.rating}, rank=${prevStats?.rank}`);

    if (!verification.isValid) {
      console.log(`  Live verify:     FAILED — ${verification.error}`);
      if (APPLY) {
        conn.connectionStatus = 'sync_failed';
        conn.lastError = verification.error;
        await conn.save();
        await PlatformStatistics.findOneAndUpdate(
          { connectedPlatformId: conn._id },
          {
            $set: {
              totalSolved: null,
              rating: null,
              maxRating: null,
              rank: null,
              contestsParticipated: 0,
              rawStatistics: { error: verification.error, verifiedAt: new Date().toISOString() },
            },
          },
          { upsert: true }
        );
        console.log('  Action:          Marked sync_failed and cleared unverified stats.');
      }
      continue;
    }

    const s = verification.stats;
    const profileUrl = verification.profileUrl || getProfileUrl(conn.platform, verification.username);
    console.log(`  Verified handle: ${verification.username}`);
    console.log(`  Profile URL:     ${profileUrl}`);
    console.log(`  Verified stats:  totalSolved=${s.totalSolved}, rating=${s.rating}, rank=${s.rank}, contests=${s.contestsParticipated}`);

    if (APPLY) {
      conn.username = verification.username;
      conn.profileUrl = profileUrl;
      conn.connectionStatus = 'connected';
      conn.verifiedAt = new Date();
      conn.lastSyncedAt = new Date();
      conn.lastError = '';
      await conn.save();

      await PlatformStatistics.findOneAndUpdate(
        { connectedPlatformId: conn._id },
        {
          $set: {
            userId: conn.userId,
            platform: conn.platform,
            totalSolved: s.totalSolved,
            rating: s.rating,
            maxRating: s.maxRating,
            rank: s.rank,
            contestsParticipated: s.contestsParticipated ?? 0,
            rawStatistics: s,
          },
        },
        { upsert: true }
      );

      await User.findByIdAndUpdate(conn.userId, {
        $set: {
          [`connectedPlatforms.${conn.platform}.handle`]: verification.username,
          [`connectedPlatforms.${conn.platform}.isConnected`]: true,
          [`connectedPlatforms.${conn.platform}.lastSyncedAt`]: new Date(),
          [`connectedPlatforms.${conn.platform}.stats`]: s,
        },
      });
      console.log('  Action:          UPDATED with verified live statistics.');
    } else {
      console.log('  Action:          Dry-run only (pass --apply to write changes).');
    }
  }

  await mongoose.disconnect();
  console.log('\nDone.');
}

run().catch((err) => {
  console.error('Fix script failed:', err.message);
  process.exit(1);
});
