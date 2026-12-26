import React, { useEffect, useState, useCallback } from 'react';
import {
  getCombinedStats,
  getSyncStatus,
  connectPlatform,
  disconnectPlatform,
  syncPlatform,
  syncAllPlatforms,
} from '../api/sync';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorHandler';
import PageHeader from '../components/layout/PageHeader';
import PracticeHeatmap from '../components/analytics/PracticeHeatmap';
import {
  RefreshCw,
  ExternalLink,
  Unlink,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';

const STATUS_META = {
  connected: { label: 'Connected', cls: 'text-accent' },
  not_connected: { label: 'Not Connected', cls: 'text-muted' },
  syncing: { label: 'Syncing', cls: 'text-medium' },
  sync_failed: { label: 'Sync Failed', cls: 'text-danger' },
  manual_connection_required: { label: 'Manual Connection Required', cls: 'text-medium' },
};

const PlatformLogo = ({ platform }) => {
  if (platform === 'leetcode') {
    return (
      <svg className="w-5 h-5 text-[#E6A23C]" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 4.818 3.551 5.973 5.973 0 0 0 3.324-.766l5.882-4.148a1.378 1.378 0 0 0 .438-.961 1.378 1.378 0 0 0-.438-.962L10.37 8.07l4.074-4.36A1.374 1.374 0 0 0 13.483 0zm-2.88 8.877l4.364 4.364-4.819 3.398a3.178 3.178 0 0 1-1.77.408 3.16 3.16 0 0 1-2.568-1.892 3.11 3.11 0 0 1-.186-.542 2.946 2.946 0 0 1-.033-1.258 2.808 2.808 0 0 1 .644-1.121l4.368-3.357zM19.98 12.012a1.374 1.374 0 0 0-.961.438l-2.073 2.073a1.378 1.378 0 0 0 1.95 1.95l2.073-2.073a1.374 1.374 0 0 0-.989-2.388z" />
      </svg>
    );
  }
  if (platform === 'codeforces') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <rect x="1.5" y="9" width="5" height="13" rx="1.5" fill="#FFC107" />
        <rect x="9.5" y="3" width="5" height="19" rx="1.5" fill="#2196F3" />
        <rect x="17.5" y="6.5" width="5" height="15.5" rx="1.5" fill="#F44336" />
      </svg>
    );
  }
  if (platform === 'gfg') return <span className="text-xs font-bold font-mono text-[#00A878]">GFG</span>;
  return <span className="text-xs font-bold font-mono text-text-secondary">CC</span>;
};

const fmtRelative = (d) => {
  if (!d) return 'Never';
  const diffSec = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

const FALLBACK_META = [
  { platform: 'leetcode', displayName: 'LeetCode', apiType: 'Public GraphQL API', apiCapability: 'Public profile solved counts (Easy/Medium/Hard), ranking, and recent accepted submissions.', limitations: 'Enter your public username or profile URL.', placeholder: 'e.g. lee215 or leetcode.com/u/lee215' },
  { platform: 'codeforces', displayName: 'Codeforces', apiType: 'Official REST API', apiCapability: 'Official user info, current/max rating, rank title, and accepted submissions.', limitations: 'Enter your public handle to verify and sync.', placeholder: 'e.g. tourist or codeforces.com/profile/tourist' },
  { platform: 'gfg', displayName: 'GeeksforGeeks', apiType: 'Public Profile (Limited)', apiCapability: 'Publicly accessible solved count, coding score, and institute rank where permitted.', limitations: 'Manual profile URL/username required.', placeholder: 'e.g. username or geeksforgeeks.org/profile/username' },
  { platform: 'codechef', displayName: 'CodeChef', apiType: 'Public Profile (Rate-Limited)', apiCapability: 'Publicly accessible rating, stars, and global/country rank where permitted.', limitations: 'Rate-limited; supports manual profile linking.', placeholder: 'e.g. handle or codechef.com/users/handle' },
];

const PlatformsPage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [usingLegacyFallback, setUsingLegacyFallback] = useState(false);
  const [inputs, setInputs] = useState({});
  const [connecting, setConnecting] = useState({});
  const [syncing, setSyncing] = useState({});
  const [syncingAll, setSyncingAll] = useState(false);

  const loadData = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError('');
      setUsingLegacyFallback(false);
      const res = await getCombinedStats();
      if (res?.success) setData(res.data);
    } catch (err) {
      if (err?.response?.status === 404) {
        // Fallback to existing live /api/sync/status endpoint while backend deploy rolls out
        try {
          const legacyRes = await getSyncStatus();
          if (legacyRes?.success && legacyRes.data) {
            const mapped = FALLBACK_META.map((m) => {
              const entry = legacyRes.data[m.platform] || {};
              const isConnected = Boolean(entry.isConnected && entry.handle);
              const stats = entry.stats || {};
              return {
                ...m,
                autoDiscoverySupported: false,
                isConnected,
                connectionStatus: isConnected ? 'connected' : 'manual_connection_required',
                username: isConnected ? entry.handle : null,
                profileUrl: entry.profileUrl || (isConnected
                  ? m.platform === 'leetcode' ? `https://leetcode.com/u/${entry.handle}/`
                  : m.platform === 'codeforces' ? `https://codeforces.com/profile/${entry.handle}`
                  : m.platform === 'gfg' ? `https://www.geeksforgeeks.org/profile/${entry.handle}/`
                  : `https://www.codechef.com/users/${entry.handle}`
                  : ''),
                lastSyncedAt: entry.lastSyncedAt || null,
                lastError: '',
                totalSynced: entry.totalSynced || 0,
                stats: {
                  totalSolved: stats.totalSolved || 0,
                  easySolved: stats.easy || 0,
                  mediumSolved: stats.medium || 0,
                  hardSolved: stats.hard || 0,
                  rating: stats.rating ?? null,
                  maxRating: stats.maxRating ?? null,
                  rank: stats.rank || stats.stars || null,
                  contestsParticipated: stats.contestsParticipated || 0,
                },
              };
            });
            setUsingLegacyFallback(true);
            setData({
              totalConnectedPlatforms: mapped.filter((p) => p.isConnected).length,
              totalUniqueProblemsSolved: null,
              totalCatalogedProblems: mapped.reduce((sum, p) => sum + (p.totalSynced || 0), 0),
              platforms: mapped,
              recentSubmissions: [],
              recentSyncLogs: [],
              activityHeatmap: [],
            });
            return;
          }
        } catch {
          // Fall through to friendly error state
        }
        setError('Platform sync service is updating right now. Please refresh and try again shortly.');
      } else {
        setError(getErrorMessage(err, 'Unable to load platform connections.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Platforms · CodeFolio';
    loadData();
  }, [loadData]);

  const handleConnect = async (platform) => {
    const val = (inputs[platform] || '').trim();
    if (!val) {
      toast.error('Please enter your public username or profile URL.');
      return;
    }
    setConnecting((p) => ({ ...p, [platform]: true }));
    try {
      const res = await connectPlatform(platform, val);
      toast.success(res.message || 'Platform connected');
      setInputs((p) => ({ ...p, [platform]: '' }));
      await loadData(false);
      window.dispatchEvent(new CustomEvent('problem-created'));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to verify platform account.'));
    } finally {
      setConnecting((p) => ({ ...p, [platform]: false }));
    }
  };

  const handleSync = async (platform) => {
    setSyncing((p) => ({ ...p, [platform]: true }));
    try {
      const res = await syncPlatform(platform);
      toast.success(res.message || 'Sync complete');
      await loadData(false);
      window.dispatchEvent(new CustomEvent('problem-created'));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Synchronization failed.'));
      await loadData(false);
    } finally {
      setSyncing((p) => ({ ...p, [platform]: false }));
    }
  };

  const handleSyncAll = async () => {
    setSyncingAll(true);
    try {
      const res = await syncAllPlatforms();
      toast.success(res.message || 'Synced all connected platforms');
      await loadData(false);
      window.dispatchEvent(new CustomEvent('problem-created'));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Batch sync failed.'));
    } finally {
      setSyncingAll(false);
    }
  };

  const handleDisconnect = async (platform, displayName) => {
    if (!window.confirm(`Disconnect ${displayName}? Previously synced problems will remain in your catalog.`)) return;
    try {
      await disconnectPlatform(platform);
      toast.success(`Disconnected ${displayName}`);
      await loadData(false);
      window.dispatchEvent(new CustomEvent('problem-created'));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to disconnect platform.'));
    }
  };

  const platforms = data?.platforms || [];
  const connectedCount = data?.totalConnectedPlatforms ?? 0;
  const latestSync = platforms
    .map((p) => p.lastSyncedAt)
    .filter(Boolean)
    .sort((a, b) => new Date(b) - new Date(a))[0];

  return (
    <div className="space-y-9 animate-fade-up">
      <PageHeader
        title="Platforms"
        subtitle="Connect your public coding profiles for deduplicated statistics and automated syncing."
        actions={
          connectedCount > 0 && (
            <button
              type="button"
              disabled={syncingAll}
              onClick={handleSyncAll}
              className="btn-primary !h-9 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? 'animate-spin' : ''}`} />
              <span>{syncingAll ? 'Syncing All…' : 'Sync All'}</span>
            </button>
          )
        }
      />

      {/* Unified Deduplicated KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5 py-5 border-y border-line">
        <div>
          <p className="text-xs text-text-secondary">Connected Platforms</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">
            {loading ? '—' : `${connectedCount} / 4`}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Unique Problems Solved</p>
          <p className="text-2xl font-semibold text-accent tabular-nums mt-1">
            {loading ? '—' : data?.totalUniqueProblemsSolved ?? '—'}
          </p>
          <p className="text-[11px] text-muted mt-0.5">Deduplicated by ID & URL</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Cataloged Problems</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">
            {loading ? '—' : data?.totalCatalogedProblems ?? 0}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Last Synchronized</p>
          <p className="text-xl font-semibold text-text mt-1.5">
            {loading ? '—' : fmtRelative(latestSync)}
          </p>
        </div>
      </section>

      {error && !loading && (
        <div className="py-8 text-center space-y-2 border-b border-line">
          <AlertCircle className="w-5 h-5 text-danger mx-auto" />
          <p className="text-sm text-danger">{error}</p>
          <button type="button" onClick={() => loadData()} className="btn-secondary text-xs">Retry</button>
        </div>
      )}

      {usingLegacyFallback && !loading && (
        <div className="px-4 py-2.5 rounded-lg bg-surface-2 text-xs text-text-secondary">
          Connected platforms loaded via standard status API. Sync history and cross-platform deduplicated stats will appear automatically once the latest backend deploy finishes on Render.
        </div>
      )}

      {/* Platform Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading
          ? [1, 2, 3, 4].map((i) => <div key={i} className="h-52 rounded-xl bg-surface-2 animate-pulse" />)
          : platforms.map((plat) => {
              const isBusy = Boolean(syncing[plat.platform]);
              const isConnecting = Boolean(connecting[plat.platform]);
              const effectiveStatus = isBusy ? 'syncing' : plat.connectionStatus;
              const statusMeta = STATUS_META[effectiveStatus] || STATUS_META.not_connected;

              return (
                <article
                  key={plat.platform}
                  className="rounded-xl border border-line bg-card p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Top Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-surface-2 flex items-center justify-center shrink-0">
                          <PlatformLogo platform={plat.platform} />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-base font-semibold text-text">{plat.displayName}</h2>
                          <p className="text-xs text-muted truncate">{plat.apiType}</p>
                        </div>
                      </div>

                      <span className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${statusMeta.cls}`}>
                        {effectiveStatus === 'connected' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {effectiveStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                        {effectiveStatus === 'sync_failed' && <AlertCircle className="w-3.5 h-3.5" />}
                        {effectiveStatus === 'manual_connection_required' && <Clock className="w-3.5 h-3.5" />}
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>

                    {/* Connected State */}
                    {plat.isConnected ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-sm py-2 border-y border-line">
                          <a
                            href={plat.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-text hover:text-accent inline-flex items-center gap-1.5"
                          >
                            <span>@{plat.username}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-muted" />
                          </a>
                          <span className="text-xs text-muted">
                            Synced {fmtRelative(plat.lastSyncedAt)}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                          <div>
                            <p className="text-muted">Solved</p>
                            <p className="text-base font-semibold text-text mt-0.5">{plat.stats.totalSolved ?? '—'}</p>
                          </div>
                          {plat.platform === 'leetcode' ? (
                            <>
                              <div>
                                <p className="text-easy">Easy</p>
                                <p className="text-base font-semibold text-text mt-0.5">{plat.stats.easySolved}</p>
                              </div>
                              <div>
                                <p className="text-medium">Medium</p>
                                <p className="text-base font-semibold text-text mt-0.5">{plat.stats.mediumSolved}</p>
                              </div>
                              <div>
                                <p className="text-hard">Hard</p>
                                <p className="text-base font-semibold text-text mt-0.5">{plat.stats.hardSolved}</p>
                              </div>
                            </>
                          ) : (
                            <>
                              <div>
                                <p className="text-muted">Rating</p>
                                <p className="text-base font-semibold text-text mt-0.5">
                                  {plat.stats.rating ?? '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted">Rank</p>
                                <p className="text-sm font-medium text-text mt-1 capitalize truncate">
                                  {plat.stats.rank ?? '—'}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted">Contests</p>
                                <p className="text-base font-semibold text-text mt-0.5">
                                  {plat.stats.contestsParticipated || 0}
                                </p>
                              </div>
                            </>
                          )}
                        </div>

                        {plat.lastError && (
                          <p className="text-xs text-danger bg-danger/10 rounded-lg px-3 py-2">
                            Last sync error: {plat.lastError}
                          </p>
                        )}
                      </div>
                    ) : (
                      /* Disconnected / Manual Connection Required */
                      <div className="space-y-3">
                        <p className="text-xs text-text-secondary leading-relaxed">
                          {plat.apiCapability}
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={inputs[plat.platform] || ''}
                            onChange={(e) => setInputs((p) => ({ ...p, [plat.platform]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && handleConnect(plat.platform)}
                            placeholder={plat.placeholder}
                            disabled={isConnecting}
                            className="input-base h-9 text-xs flex-1"
                          />
                          <button
                            type="button"
                            disabled={isConnecting}
                            onClick={() => handleConnect(plat.platform)}
                            className="btn-primary !h-9 !min-h-0 px-3.5 text-xs shrink-0"
                          >
                            {isConnecting ? 'Verifying…' : 'Connect'}
                          </button>
                        </div>
                        <p className="text-[11px] text-muted">{plat.limitations}</p>
                      </div>
                    )}
                  </div>

                  {/* Connected Footer Actions */}
                  {plat.isConnected && (
                    <div className="flex items-center justify-between pt-3 border-t border-line">
                      <button
                        type="button"
                        onClick={() => handleDisconnect(plat.platform, plat.displayName)}
                        className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-danger transition-colors cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Disconnect</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || syncingAll}
                        onClick={() => handleSync(plat.platform)}
                        className="btn-secondary !h-8 !min-h-0 px-3 text-xs"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                        <span>{isBusy ? 'Syncing…' : 'Sync Now'}</span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
      </section>

      {/* Unified Practice Heatmap */}
      {!loading && (data?.activityHeatmap || []).length > 0 && (
        <PracticeHeatmap heatmapData={data.activityHeatmap} isLoading={false} />
      )}

      {/* Recent Submissions & Sync Logs */}
      {!loading && ((data?.recentSubmissions || []).length > 0 || (data?.recentSyncLogs || []).length > 0) && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 pt-2">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-text">Recent Submissions</h2>
            {(data.recentSubmissions || []).length === 0 ? (
              <p className="text-sm text-text-secondary py-6 border-t border-line">No submissions synced yet.</p>
            ) : (
              <div className="border-t border-b border-line divide-y divide-line">
                {data.recentSubmissions.slice(0, 6).map((sub) => (
                  <div key={sub.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <a
                      href={sub.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-text hover:text-accent truncate"
                    >
                      {sub.title}
                    </a>
                    <span className="text-xs text-muted uppercase shrink-0">{sub.platform}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-text">Recent Sync Activity</h2>
            {(data.recentSyncLogs || []).length === 0 ? (
              <p className="text-sm text-text-secondary py-6 border-t border-line">No sync logs recorded yet.</p>
            ) : (
              <div className="border-t border-b border-line divide-y divide-line">
                {data.recentSyncLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                    <div className="min-w-0">
                      <span className="font-medium text-text uppercase">{log.platform}</span>
                      <span className="text-muted ml-2">
                        {log.syncStatus === 'success'
                          ? `+${log.syncedCount} new · ${log.skippedDuplicates} skipped`
                          : log.errorMessage || log.syncStatus}
                      </span>
                    </div>
                    <span className={`font-medium shrink-0 ${log.syncStatus === 'success' ? 'text-accent' : log.syncStatus === 'failed' ? 'text-danger' : 'text-medium'}`}>
                      {log.syncStatus}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default PlatformsPage;
