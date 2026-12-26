import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { fetchPublicProfile } from '../../api/leaderboard';
import PracticeHeatmap from '../analytics/PracticeHeatmap';
import { X, Trophy, Flame, CalendarDays, ExternalLink, Award } from 'lucide-react';

const PLATFORM_LABELS = {
  leetcode: 'LeetCode',
  codeforces: 'Codeforces',
  gfg: 'GeeksforGeeks',
  codechef: 'CodeChef',
  hackerrank: 'HackerRank',
  atcoder: 'AtCoder',
  other: 'Other',
};

const getInitials = (name) =>
  String(name || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const PublicProfileModal = ({ userId, onClose }) => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setLoading(true);
    setError('');
    setProfile(null);

    fetchPublicProfile(userId)
      .then((res) => {
        if (!active) return;
        if (res?.success) setProfile(res.data);
        else setError('Unable to load public profile.');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || 'Unable to load public profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [userId, onClose]);

  if (!userId) return null;

  const joinedLabel = profile?.joinedAt
    ? new Date(profile.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Public coding profile"
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto custom-scrollbar rounded-2xl bg-[#FFFFFF] dark:bg-[#202520] border border-[#EEEEEE] dark:border-[#303630] shadow-[0_24px_64px_rgba(0,0,0,0.22)] p-6 space-y-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          {loading ? (
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-surface-2 animate-pulse" />
              <div className="space-y-2">
                <div className="w-36 h-4 rounded bg-surface-2 animate-pulse" />
                <div className="w-24 h-3 rounded bg-surface-2 animate-pulse" />
              </div>
            </div>
          ) : profile ? (
            <div className="flex items-center gap-3.5 min-w-0">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  className="w-12 h-12 rounded-full object-cover border border-line shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-accent/12 text-accent font-semibold text-base flex items-center justify-center shrink-0">
                  {getInitials(profile.name)}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-text truncate">{profile.name}</h2>
                <p className="text-xs text-text-secondary truncate">
                  @{profile.username}
                  {joinedLabel ? ` · Joined ${joinedLabel}` : ''}
                </p>
              </div>
            </div>
          ) : (
            <h2 className="text-lg font-semibold text-text">Public Profile</h2>
          )}

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface-2 transition-colors cursor-pointer shrink-0"
            aria-label="Close profile"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="py-10 text-center text-sm text-danger">{error}</div>
        )}

        {loading && !error && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-line">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-surface-2 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && profile && (
          <>
            {/* Rank Strip */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/10 text-accent font-medium tabular-nums">
                <Trophy className="w-3.5 h-3.5" />
                Global #{profile.ranks.global ?? '—'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 text-text-secondary font-medium tabular-nums">
                Weekly #{profile.ranks.weekly ?? '—'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-2 text-text-secondary font-medium tabular-nums">
                Monthly #{profile.ranks.monthly ?? '—'}
              </span>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 py-4 border-y border-line">
              <div>
                <p className="text-xs text-text-secondary">Overall Points</p>
                <p className="text-xl font-semibold text-accent tabular-nums mt-0.5">
                  {profile.stats.points}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-secondary">Problems Solved</p>
                <p className="text-xl font-semibold text-text tabular-nums mt-0.5">
                  {profile.stats.problemsSolved}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-secondary inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-accent" />
                  Streak
                </p>
                <p className="text-xl font-semibold text-text tabular-nums mt-0.5">
                  {profile.stats.currentStreak}d
                  <span className="text-[11px] font-normal text-muted ml-1">
                    (best {profile.stats.longestStreak}d)
                  </span>
                </p>
              </div>
              <div>
                <p className="text-xs text-text-secondary inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-muted" />
                  Active Days
                </p>
                <p className="text-xl font-semibold text-text tabular-nums mt-0.5">
                  {profile.stats.activeDays}
                </p>
              </div>
            </div>

            {/* Difficulty Breakdown */}
            <div className="flex flex-wrap items-center gap-6 text-xs tabular-nums">
              <span className="text-text-secondary">
                Easy <strong className="text-easy font-semibold ml-1">{profile.stats.easySolved}</strong>
              </span>
              <span className="text-text-secondary">
                Medium <strong className="text-medium font-semibold ml-1">{profile.stats.mediumSolved}</strong>
              </span>
              <span className="text-text-secondary">
                Hard <strong className="text-hard font-semibold ml-1">{profile.stats.hardSolved}</strong>
              </span>
            </div>

            {/* Connected Platforms */}
            {profile.platforms?.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-text flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-accent" />
                  Connected Platforms
                </h3>
                <div className="divide-y divide-line border-y border-line">
                  {profile.platforms.map((plat) => (
                    <div
                      key={plat.platform}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-text">
                          {PLATFORM_LABELS[plat.platform] || plat.platform}
                        </span>
                        {plat.profileUrl ? (
                          <a
                            href={plat.profileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 text-text-secondary hover:text-accent inline-flex items-center gap-1"
                          >
                            <span>@{plat.username}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="ml-2 text-muted">@{plat.username}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-text-secondary tabular-nums shrink-0">
                        {plat.totalSolved !== null && <span>{plat.totalSolved} solved</span>}
                        {plat.rating !== null && <span>{plat.rating} rating</span>}
                        {plat.rank && <span className="capitalize">{plat.rank}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activity Heatmap */}
            {profile.activityHeatmap?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-text">Practice Activity</h3>
                <PracticeHeatmap heatmapData={profile.activityHeatmap} isLoading={false} />
              </div>
            )}

            {/* Recent Solved Problems */}
            {profile.recentProblems?.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-text">Recent Solved Problems</h3>
                <div className="divide-y divide-line border-y border-line">
                  {profile.recentProblems.slice(0, 6).map((prob) => (
                    <div
                      key={prob.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <a
                        href={prob.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-text hover:text-accent truncate"
                      >
                        {prob.title}
                      </a>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={
                            prob.difficulty === 'easy'
                              ? 'badge-easy'
                              : prob.difficulty === 'hard'
                              ? 'badge-hard'
                              : 'badge-medium'
                          }
                        >
                          {prob.difficulty}
                        </span>
                        <span className="text-muted uppercase text-[10px]">
                          {prob.platform}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
};

export default PublicProfileModal;
