import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  fetchAnalyticsSummary,
  fetchRecentActivity,
} from '../api/analytics';
import { fetchProblemRecommendations } from '../api/problems';
import { getErrorMessage } from '../utils/errorHandler';
import { getRank } from '../utils/profileUtils';
import Reveal from '../components/common/Reveal';
import Highlight from '../components/ui/Highlight';
import {
  Trophy,
  Flame,
  Target,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Terminal,
  Code2,
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [recommendations, setRecommendations] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(true);

  const [recentActivity, setRecentActivity] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  const loadData = useCallback(async () => {
    // 1. Summary
    try {
      setLoadingSummary(true);
      const res = await fetchAnalyticsSummary();
      if (res?.success) setSummary(res.data);
    } catch (err) {
      setSummaryError(getErrorMessage(err, 'Unable to load summary.'));
    } finally {
      setLoadingSummary(false);
    }

    // 2. Problem recommendations
    try {
      setLoadingRecommendations(true);
      const res = await fetchProblemRecommendations();
      if (res?.success) setRecommendations(res.data || null);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoadingRecommendations(false);
    }

    // 3. Recent activity
    try {
      setLoadingActivity(true);
      const res = await fetchRecentActivity();
      if (res?.success) setRecentActivity(res.data || []);
    } catch (err) {
      console.error('Failed to load recent activity:', err);
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Overview · CodeFolio';
    loadData();
  }, [loadData]);

  // Listen for problem creation or attempt updates
  useEffect(() => {
    const handleUpdate = () => loadData();
    window.addEventListener('problem-created', handleUpdate);
    return () => window.removeEventListener('problem-created', handleUpdate);
  }, [loadData]);

  const hasZeroData =
    !loadingSummary &&
    summary &&
    summary.totalProblems === 0 &&
    summary.totalAttempts === 0;

  const solvedPct =
    summary?.totalProblems > 0
      ? Math.round((summary.solvedProblems / summary.totalProblems) * 100)
      : 0;

  // Calculate today's solved problems from recent activity
  const todayStr = new Date().toISOString().slice(0, 10);
  const solvedTodayCount = recentActivity.filter((a) => {
    if (!a.attemptedAt) return false;
    return a.attemptedAt.slice(0, 10) === todayStr && a.status === 'solved';
  }).length;
  const dailyTarget = 2; // Recommended daily goal: 2 problems/day

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Developer';
  const rank = useMemo(() => getRank(summary?.solvedProblems ?? 0), [summary?.solvedProblems]);

  const dailyFocus = recommendations?.dailyFocus;

  return (
    <div className="space-y-6 pb-8 animate-fade-up">
      {/* ── Cockpit Header ─────────────────────────────────────────────── */}
      <Reveal delay={0} y={8}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-card-edge">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                {greeting}, <span className="font-semibold text-text">{firstName}</span>
              </h1>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border"
                style={{
                  color: rank.color,
                  borderColor: `${rank.color}35`,
                  background: 'transparent',
                }}
              >
                {rank.Icon && <rank.Icon className="w-3.5 h-3.5" />}
                <span>{rank.label}</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-text-secondary mt-1">
              Elevate problem solving through <Highlight>spaced repetition and analytics</Highlight>.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/compiler"
              className="btn-primary text-xs inline-flex items-center gap-1.5 px-3.5 py-2 font-medium"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Open Compiler</span>
            </Link>
          </div>
        </div>
      </Reveal>

      {/* ── 3 Essential HUD Metric Cards ─────────────────────────────────── */}
      {!hasZeroData && summary && (
        <Reveal delay={20} y={10}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {/* 1. Problems Solved */}
            <div className="card-chai p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Problems Solved</span>
                <div className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-accent">
                  <Trophy className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {summary.solvedProblems ?? 0}
                  </span>
                  <span className="text-xs text-muted">/ {summary.totalProblems ?? 0}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                  <span>Catalog progress</span>
                  <span className="font-mono font-medium text-accent">{solvedPct}%</span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(4, solvedPct))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Current Streak */}
            <div className="card-chai p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Current Streak</span>
                <div className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-accent">
                  <Flame className="w-3.5 h-3.5 text-accent" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {summary.currentStreak ?? 1}
                  </span>
                  <span className="text-xs text-muted">Days</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                  <span>Best streak</span>
                  <span className="font-mono font-medium text-text-secondary">
                    {summary.longestStreak ?? 1}d record
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(12, ((summary.currentStreak || 1) / Math.max(summary.longestStreak || 1, 1)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 3. Daily Goal */}
            <div className="card-chai p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Daily Goal</span>
                <div className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-highlight">
                  <Target className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {solvedTodayCount}
                  </span>
                  <span className="text-xs text-muted">/ {dailyTarget} goal</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                  <span>Daily quota</span>
                  <span className="font-mono font-medium text-highlight">
                    {Math.round((solvedTodayCount / dailyTarget) * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-highlight rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(8, (solvedTodayCount / dailyTarget) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* ── Zero State ─────────────────────────────────────────────────── */}
      {hasZeroData ? (
        <Reveal delay={40}>
          <div className="p-10 text-center rounded-xl card-chai border border-line">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4 text-accent">
              <Terminal className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-text">Welcome to your developer workspace</h2>
            <p className="text-xs text-muted mt-1.5 max-w-sm mx-auto leading-relaxed">
              Start by practicing foundational problems in the interactive Compiler or sync your past progress.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-5">
              <Link to="/compiler" className="btn-primary text-xs inline-flex items-center gap-1.5 px-4 py-2">
                <Terminal className="w-3.5 h-3.5" />
                <span>Open Compiler</span>
              </Link>
              <Link to="/platforms" className="btn-secondary text-xs inline-flex items-center gap-1.5 px-4 py-2">
                <span>Connect Platforms</span>
              </Link>
            </div>
          </div>
        </Reveal>
      ) : (
        /* ── Core Section: Today's Recommended Problem & Recent Activity ─── */
        <Reveal delay={40} y={15}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Today's Recommended Problem (5 cols) */}
            <div className="lg:col-span-5 card-chai p-5 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-accent uppercase tracking-wider font-mono">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Recommended Problem</span>
                  </span>
                  {dailyFocus && (
                    <span
                      className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                        dailyFocus.difficulty === 'easy'
                          ? 'text-easy border-easy/30 bg-easy/10'
                          : dailyFocus.difficulty === 'medium'
                          ? 'text-medium border-medium/30 bg-medium/10'
                          : 'text-hard border-hard/30 bg-hard/10'
                      }`}
                    >
                      {dailyFocus.difficulty}
                    </span>
                  )}
                </div>

                {dailyFocus ? (
                  <div>
                    <h3 className="text-lg font-bold text-foreground">
                      {dailyFocus.title}
                    </h3>
                    <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                      Curated based on your weakest topic and algorithmic recall schedule to strengthen your pattern recognition.
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      {(dailyFocus.topics || []).map((t) => (
                        <span
                          key={t}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 text-text-secondary border border-card-edge"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      Select a problem to begin today's session
                    </h3>
                    <p className="text-xs text-text-secondary mt-1 leading-relaxed">
                      Solve a problem in the Compiler to establish today's streak and reinforce retention.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-card-edge flex items-center justify-between">
                <span className="text-xs text-muted font-mono">
                  Estimated: 25 mins
                </span>
                <Link
                  to={dailyFocus?.id ? `/compiler/${dailyFocus.id}` : '/compiler'}
                  className="btn-primary text-xs inline-flex items-center gap-1.5 px-4 py-2 font-medium"
                >
                  <span>Solve in Compiler</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Recent Activity (7 cols) */}
            <div className="lg:col-span-7 card-chai p-5 rounded-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-accent" />
                    <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
                  </div>
                  <Link
                    to="/analytics"
                    className="text-xs text-accent hover:text-accent-hover font-medium flex items-center gap-1"
                  >
                    <span>Full Analytics</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {loadingActivity ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-10 w-full shimmer rounded-lg" />
                    <div className="h-10 w-full shimmer rounded-lg" />
                    <div className="h-10 w-full shimmer rounded-lg" />
                  </div>
                ) : recentActivity.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted border border-dashed border-line rounded-lg">
                    No practice attempts logged yet. Run your first solution in the Compiler!
                  </div>
                ) : (
                  <div className="divide-y divide-card-edge overflow-hidden rounded-lg border border-card-edge">
                    {recentActivity.slice(0, 5).map((activity) => {
                      const isSolved = activity.status === 'solved';
                      return (
                        <div
                          key={activity.id}
                          className="p-3 bg-surface-2/30 hover:bg-surface-2/70 transition-colors flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                isSolved
                                  ? 'bg-easy/10 text-easy'
                                  : 'bg-accent/10 text-accent'
                              }`}
                            >
                              {isSolved ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <AlertCircle className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <Link
                                to={`/compiler/${activity.problemId}`}
                                className="font-medium text-foreground hover:text-accent truncate block transition-colors"
                              >
                                {activity.title}
                              </Link>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted">
                                <span
                                  className={`font-mono uppercase ${
                                    activity.difficulty === 'easy'
                                      ? 'text-easy'
                                      : activity.difficulty === 'medium'
                                      ? 'text-medium'
                                      : 'text-hard'
                                  }`}
                                >
                                  {activity.difficulty}
                                </span>
                                <span>·</span>
                                <span>
                                  {activity.attemptedAt
                                    ? new Date(activity.attemptedAt).toLocaleDateString()
                                    : 'Recently'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                                isSolved
                                  ? 'bg-easy/15 text-easy border border-easy/25'
                                  : 'bg-accent/15 text-accent border border-accent/25'
                              }`}
                            >
                              {isSolved ? 'Solved' : 'Attempted'}
                            </span>
                            <Link
                              to={`/compiler/${activity.problemId}`}
                              className="p-1 text-muted hover:text-foreground transition-colors"
                              title="Open in Compiler"
                            >
                              <Terminal className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-card-edge flex items-center justify-between text-xs text-muted">
                <span>Showing latest attempts</span>
                <Link
                  to="/practice"
                  className="text-text-secondary hover:text-accent font-medium flex items-center gap-1"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Browse All Problems</span>
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      )}
    </div>
  );
};

export default DashboardPage;
