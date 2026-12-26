const ConnectedPlatform = require('../models/ConnectedPlatform');

const DEFAULT_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
let schedulerHandle = null;

/**
 * Starts an opt-in background synchronization job (ENABLE_BACKGROUND_SYNC=true).
 * Skips platforms synced within the last 6 hours and never crashes the server.
 */
function startPlatformSyncScheduler(performPlatformSync) {
  if (process.env.ENABLE_BACKGROUND_SYNC !== 'true') {
    return null;
  }
  if (schedulerHandle) return schedulerHandle;

  const runTick = async () => {
    try {
      const cutoff = new Date(Date.now() - DEFAULT_INTERVAL_MS);
      const staleConnections = await ConnectedPlatform.find({
        connectionStatus: { $in: ['connected', 'sync_failed'] },
        username: { $ne: '' },
        $or: [{ lastSyncedAt: null }, { lastSyncedAt: { $lt: cutoff } }],
      })
        .limit(20)
        .lean();

      for (const conn of staleConnections) {
        try {
          await performPlatformSync(conn.userId, conn.platform);
        } catch (err) {
          console.warn(`[SyncScheduler] Skipped ${conn.platform} (${conn.username}): ${err.message}`);
        }
      }
    } catch (err) {
      console.warn(`[SyncScheduler] Tick warning: ${err.message}`);
    }
  };

  schedulerHandle = setInterval(runTick, DEFAULT_INTERVAL_MS);
  if (schedulerHandle.unref) schedulerHandle.unref();
  console.log('⏱️  [SyncScheduler]: Background platform sync enabled (every 6h).');
  return schedulerHandle;
}

module.exports = { startPlatformSyncScheduler };
