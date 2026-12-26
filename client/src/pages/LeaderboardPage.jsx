import React, { useState, useEffect, useCallback } from 'react';
import { fetchLeaderboard } from '../api/leaderboard';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/layout/PageHeader';
import PaginationBar from '../components/ui/PaginationBar';
import PublicProfileModal from '../components/leaderboard/PublicProfileModal';
import { Trophy, Medal, Flame, Search, CalendarDays, Info } from 'lucide-react';

const PERIODS = [
  { key: 'global', label: 'Global' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
];

const getInitials = (name) =>
  String(name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const RankBadge = ({ rank }) => {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-500/15 text-amber-500 font-semibold text-xs">
        <Trophy className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-slate-400/15 text-slate-500 dark:text-slate-300 font-semibold text-xs">
        <Medal className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-orange-500/15 text-orange-500 font-semibold text-xs">
        <Medal className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 text-xs font-medium text-text-secondary tabular-nums">
      #{rank}
    </span>
  );
};

const Avatar = ({ src, name, size = 'md' }) => {
  const cls = size === 'lg' ? 'w-11 h-11 text-sm' : 'w-8 h-8 text-xs';
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${cls} rounded-full object-cover border border-line shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div
      className={`${cls} rounded-full bg-accent/12 text-accent font-semibold flex items-center justify-center shrink-0`}
    >
      {getInitials(name)}
    </div>
  );
};

const TOP_STYLE = {
  1: {
    ring: 'border-amber-500/35 bg-amber-500/[0.04]',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    label: '1st Place',
  },
  2: {
    ring: 'border-slate-400/35 bg-slate-400/[0.04]',
    badge: 'bg-slate-400/15 text-slate-600 dark:text-slate-300',
    label: '2nd Place',
  },
  3: {
    ring: 'border-orange-500/30 bg-orange-500/[0.04]',
    badge: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
    label: '3rd Place',
  },
};

const LeaderboardPage = () => {
  const { user } = useAuth();
  const [period, setPeriod] = useState('global');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [showScoringInfo, setShowScoringInfo] = useState(false);

  // Debounce search input cleanly
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchLeaderboard({
        period,
        search: searchQuery,
        page,
        limit: pageSize,
      });
      if (res?.success) setData(res.data);
      else setError('Unable to load leaderboard.');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [period, searchQuery, page, pageSize]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const currentUserId = user?.id;
  const currentUserEntry = data?.currentUser || null;
  const rankings = data?.rankings || [];
  const topThree = data?.topThree || [];
  const isCurrentUserVisible = rankings.some((r) => r.userId === currentUserId);
  const scoring = data?.scoringRules || { easy: 10, medium: 20, hard: 35 };

  const handlePeriodChange = (nextPeriod) => {
    if (nextPeriod === period) return;
    setPeriod(nextPeriod);
    setPage(1);
  };

  return (
    <div className="space-y-8 animate-fade-up">
      <PageHeader
        title="Leaderboard"
        subtitle="Rankings of CodeFolio coders based on unique problems solved, streaks, active days, and validated points."
        actions={
          <button
            type="button"
            onClick={() => setShowScoringInfo((v) => !v)}
            className="btn-ghost text-xs"
            aria-expanded={showScoringInfo}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Scoring</span>
          </button>
        }
      />

      {showScoringInfo && (
        <div className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-xs text-text-secondary flex flex-wrap items-center gap-x-6 gap-y-2">
          <span className="font-medium text-text">Points per unique solved problem:</span>
          <span>
            Easy <strong className="text-easy font-semibold">+{scoring.easy}</strong>
          </span>
          <span>
            Medium <strong className="text-medium font-semibold">+{scoring.medium}</strong>
          </span>
          <span>
            Hard <strong className="text-hard font-semibold">+{scoring.hard}</strong>
          </span>
          <span className="text-muted">
            Duplicate submissions & cross-listed Pattern Sheet solves are deduplicated on the backend.
          </span>
        </div>
      )}

      {/* Period Filters & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 rounded-xl bg-surface-2 self-start">
          {PERIODS.map((tab) => {
            const active = period === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handlePeriodChange(tab.key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-accent text-white'
                    : 'text-text-secondary hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or username…"
            className="input-base pl-9 h-9 text-xs"
            aria-label="Search leaderboard users"
          />
        </div>
      </div>

      {/* Top 3 Highlight Podium (shown on page 1 when not searching) */}
      {!searchQuery && page === 1 && !loading && topThree.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry, idx) => {
            const podiumPos = entry.rank <= 3 ? entry.rank : idx + 1;
            const style = TOP_STYLE[podiumPos] || TOP_STYLE[3];
            const isMe = entry.userId === currentUserId;
            return (
              <button
                key={entry.userId}
                type="button"
                onClick={() => setSelectedUserId(entry.userId)}
                className={`text-left rounded-2xl border p-5 transition-colors hover:border-accent/40 cursor-pointer ${style.ring} ${
                  isMe ? 'ring-1 ring-accent/40' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${style.badge}`}>
                    {podiumPos === 1 ? <Trophy className="w-3 h-3" /> : <Medal className="w-3 h-3" />}
                    {style.label}
                  </span>
                  {isMe && (
                    <span className="text-[11px] font-medium text-accent">You</span>
                  )}
                </div>

                <div className="flex items-center gap-3 mb-4">
                  <Avatar src={entry.avatar} name={entry.name} size="lg" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text truncate">{entry.name}</p>
                    <p className="text-xs text-text-secondary truncate">@{entry.username}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-line/80 text-xs tabular-nums">
                  <div>
                    <p className="text-muted">Points</p>
                    <p className="font-semibold text-accent mt-0.5">{entry.points}</p>
                  </div>
                  <div>
                    <p className="text-muted">Solved</p>
                    <p className="font-semibold text-text mt-0.5">{entry.problemsSolved}</p>
                  </div>
                  <div>
                    <p className="text-muted">Streak</p>
                    <p className="font-semibold text-text mt-0.5">{entry.currentStreak}d</p>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}

      {/* Pinned Logged-in User Card when outside visible rows */}
      {!loading && currentUserEntry && !isCurrentUserVisible && (
        <section className="rounded-xl border border-accent/30 bg-accent/[0.06] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold text-accent tabular-nums">
              Your Rank #{currentUserEntry.rank}
            </span>
            <Avatar src={currentUserEntry.avatar} name={currentUserEntry.name} />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setSelectedUserId(currentUserEntry.userId)}
                className="text-sm font-semibold text-text hover:text-accent truncate cursor-pointer block"
              >
                {currentUserEntry.name}
              </button>
              <p className="text-xs text-text-secondary truncate">@{currentUserEntry.username}</p>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs tabular-nums">
            <span className="text-text-secondary">
              <strong className="text-text font-semibold">{currentUserEntry.problemsSolved}</strong> solved
            </span>
            <span className="text-text-secondary">
              <strong className="text-text font-semibold">{currentUserEntry.currentStreak}d</strong> streak
            </span>
            <span className="text-accent font-semibold">{currentUserEntry.points} pts</span>
          </div>
        </section>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="py-12 text-center space-y-3 border-y border-line">
          <p className="text-sm text-danger">{error}</p>
          <button type="button" onClick={loadLeaderboard} className="btn-secondary text-xs">
            Retry
          </button>
        </div>
      )}

      {/* Main Ranking Table (Desktop) + Clean Card List (Mobile) */}
      {!error && (
        <section className="space-y-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>
              {loading
                ? 'Loading rankings…'
                : `${data?.totalMatching ?? 0} coder${(data?.totalMatching ?? 0) === 1 ? '' : 's'} ranked`}
            </span>
            {!loading && currentUserEntry && (
              <span className="tabular-nums">
                Your position: <strong className="text-accent">#{currentUserEntry.rank}</strong> of {data?.totalUsers ?? 0}
              </span>
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block border-y border-line overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-20">Rank</th>
                  <th>User</th>
                  <th className="text-right">Solved</th>
                  <th className="text-right">Active Days</th>
                  <th className="text-right">Streak</th>
                  <th className="text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [1, 2, 3, 4, 5].map((i) => (
                    <tr key={i}>
                      <td colSpan={6}>
                        <div className="h-9 rounded bg-surface-2 animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : rankings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-12 text-sm text-text-secondary">
                      {searchQuery
                        ? `No users matched "${searchQuery}".`
                        : 'No users on the leaderboard yet.'}
                    </td>
                  </tr>
                ) : (
                  rankings.map((entry) => {
                    const isMe = entry.userId === currentUserId;
                    return (
                      <tr
                        key={entry.userId}
                        onClick={() => setSelectedUserId(entry.userId)}
                        className={`cursor-pointer ${
                          isMe ? 'bg-accent/[0.06] hover:bg-accent/[0.1]' : ''
                        }`}
                      >
                        <td>
                          <RankBadge rank={entry.rank} />
                        </td>
                        <td>
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar src={entry.avatar} name={entry.name} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-text truncate flex items-center gap-2">
                                <span>{entry.name}</span>
                                {isMe && (
                                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-muted truncate">@{entry.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-right tabular-nums font-medium">{entry.problemsSolved}</td>
                        <td className="text-right tabular-nums text-text-secondary">
                          <span className="inline-flex items-center justify-end gap-1">
                            <CalendarDays className="w-3.5 h-3.5 text-muted" />
                            {entry.activeDays}
                          </span>
                        </td>
                        <td className="text-right tabular-nums text-text-secondary">
                          <span className="inline-flex items-center justify-end gap-1">
                            <Flame className={`w-3.5 h-3.5 ${entry.currentStreak > 0 ? 'text-accent' : 'text-muted'}`} />
                            {entry.currentStreak}d
                          </span>
                        </td>
                        <td className="text-right tabular-nums font-semibold text-accent">
                          {entry.points}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-line border-y border-line">
            {loading ? (
              [1, 2, 3, 4].map((i) => (
                <div key={i} className="py-3.5">
                  <div className="h-12 rounded-lg bg-surface-2 animate-pulse" />
                </div>
              ))
            ) : rankings.length === 0 ? (
              <p className="py-10 text-center text-sm text-text-secondary">
                {searchQuery
                  ? `No users matched "${searchQuery}".`
                  : 'No users on the leaderboard yet.'}
              </p>
            ) : (
              rankings.map((entry) => {
                const isMe = entry.userId === currentUserId;
                return (
                  <button
                    key={entry.userId}
                    type="button"
                    onClick={() => setSelectedUserId(entry.userId)}
                    className={`w-full text-left py-3.5 px-2 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      isMe ? 'bg-accent/[0.06]' : 'hover:bg-surface-2'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <RankBadge rank={entry.rank} />
                      <Avatar src={entry.avatar} name={entry.name} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-text truncate flex items-center gap-1.5">
                          <span>{entry.name}</span>
                          {isMe && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/15 text-accent">
                              You
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-muted truncate">
                          @{entry.username} · {entry.problemsSolved} solved · {entry.currentStreak}d streak
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-semibold text-accent">{entry.points}</p>
                      <p className="text-[10px] text-muted">pts</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {!loading && data && data.totalMatching > 0 && (
            <PaginationBar
              currentPage={data.page}
              totalItems={data.totalMatching}
              pageSize={pageSize}
              onPageChange={(p) => setPage(p)}
              onPageSizeChange={(size) => {
                setPageSize(size === 'all' ? 50 : size);
                setPage(1);
              }}
              itemLabel="users"
              pageSizeOptions={[10, 20, 50]}
            />
          )}
        </section>
      )}

      <PublicProfileModal
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
      />
    </div>
  );
};

export default LeaderboardPage;
