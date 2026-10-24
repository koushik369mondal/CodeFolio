import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  fetchAnalyticsSummary,
  fetchRevisionQueue,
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
  RotateCcw,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  Terminal,
  Code2,
  Compass,
  ChevronRight,
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [revisionQueue, setRevisionQueue] = useState([]);
  const [loadingRevision, setLoadingRevision] = useState(true);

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

    // 2. Revision queue
    try {
      setLoadingRevision(true);
      const res = await fetchRevisionQueue();
      if (res?.success) setRevisionQueue(res.data || []);
    } catch (err) {
      console.error('Failed to load revision queue:', err);
    } finally {
      setLoadingRevision(false);
    }

    // 3. Problem recommendations
    try {
      setLoadingRecommendations(true);
      const res = await fetchProblemRecommendations();
      if (res?.success) setRecommendations(res.data || null);
    } catch (err) {
      console.error('Failed to load recommendations:', err);
    } finally {
      setLoadingRecommendations(false);
    }

    // 4. Recent activity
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
  const continuePracticingList = recommendations?.continuePracticing || [];

  return (
    <div className="space-y-6 pb-8 animate-fade-up">
      {/* ── Cockpit Header ─────────────────────────────────────────────── */}
      <Reveal delay={0} y={8}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-card-edge">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-foreground">
                {greeting}, <span className="font-semibold text-white">{firstName}</span>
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

      {/* ── 4 Streamlined HUD Metric Cards ──────────────────────────────── */}
      {!hasZeroData && summary && (
        <Reveal delay={20} y={10}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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

            {/* 3. Today's Progress */}
            <div className="card-chai p-4 rounded-xl flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Today's Progress</span>
                <div className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-easy">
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
                  <span className="font-mono font-medium text-easy">
                    {Math.round((solvedTodayCount / dailyTarget) * 100)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-easy rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(8, (solvedTodayCount / dailyTarget) * 100))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 4. Problems Due for Review */}
            <Link
              to="/review"
              className="card-chai p-4 rounded-xl flex flex-col justify-between group hover:border-accent/40 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Due for Review</span>
                <div className="w-7 h-7 rounded-lg border border-line bg-surface-2 flex items-center justify-center text-medium group-hover:text-accent transition-colors">
                  <RotateCcw className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                    {revisionQueue.length}
                  </span>
                  <span className="text-xs text-muted">problems</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                  <span>Spaced recall</span>
                  <span className="font-mono font-medium text-text-secondary">
                    {revisionQueue.length === 0 ? 'Caught up' : 'Needs review'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5">
                  <div
                    className="h-full bg-medium rounded-full transition-all duration-500"
                    style={{ width: revisionQueue.length === 0 ? '100%' : '60%' }}
                  />
                </div>
              </div>
            </Link>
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
        <div className="space-y-6">
          {/* ── Row 1: Today's Focus & Spaced Recall Spotlight ──────────── */}
          <Reveal delay={40} y={15}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Today's Focus Card (7 cols) */}
              <div className="lg:col-span-7 card-chai p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-accent uppercase tracking-wider font-mono">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Today's Focus</span>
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

              {/* Review Spotlight / Fast Drill (5 cols) */}
              <div className="lg:col-span-5 card-chai p-5 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider font-mono">
                      Spaced Recall Queue
                    </span>
                    <span className="text-xs font-mono font-medium text-accent">
                      {revisionQueue.length} Due
                    </span>
                  </div>

                  {revisionQueue.length > 0 ? (
                    <div className="space-y-2.5">
                      <p className="text-xs text-text-secondary leading-relaxed">
                        These problems are currently due for spaced repetition review based on the forgetting curve algorithm:
                      </p>
                      <div className="space-y-1.5">
                        {revisionQueue.slice(0, 3).map((item) => (
                          <Link
                            key={item.id}
                            to={`/compiler/${item.id}`}
                            className="p-2.5 rounded-lg bg-surface-2/60 hover:bg-surface-2 border border-card-edge flex items-center justify-between transition-colors block group"
                          >
                            <span className="text-xs font-medium text-foreground truncate pr-2 group-hover:text-accent transition-colors">
                              {item.title}
                            </span>
                            <span
                              className={`text-[10px] font-mono uppercase px-1.5 rounded shrink-0 ${
                                item.difficulty === 'easy'
                                  ? 'text-easy bg-easy/10'
                                  : item.difficulty === 'medium'
                                  ? 'text-medium bg-medium/10'
                                  : 'text-hard bg-hard/10'
                              }`}
                            >
                              {item.difficulty}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="py-6 text-center">
                      <div className="w-9 h-9 rounded-full bg-easy/10 text-easy flex items-center justify-center mx-auto mb-2">
                        <CheckCircle2 className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-semibold text-foreground">All caught up!</p>
                      <p className="text-xs text-muted mt-1">No spaced repetition reviews due today.</p>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-card-edge">
                  <Link
                    to="/review"
                    className="text-xs text-accent hover:text-accent-hover font-medium flex items-center justify-between w-full"
                  >
                    <span>View complete revision queue</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>

          {/* ── Row 2: Continue Practicing ──────────────────────────────── */}
          <Reveal delay={60} y={15}>
            <div className="card-chai p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Continue Practicing</h3>
                  <p className="text-xs text-muted mt-0.5">Recommended algorithmic challenges ready to solve.</p>
                </div>
                <Link
                  to="/practice"
                  className="text-xs text-accent hover:text-accent-hover font-medium flex items-center gap-1"
                >
                  <span>Browse catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {continuePracticingList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {continuePracticingList.slice(0, 3).map((problem) => (
                    <div
                      key={problem.id}
                      className="p-3.5 rounded-xl border border-card-edge bg-surface-2/40 flex flex-col justify-between hover:border-accent/40 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span
                            className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded ${
                              problem.difficulty === 'easy'
                                ? 'text-easy bg-easy/10'
                                : problem.difficulty === 'medium'
                                ? 'text-medium bg-medium/10'
                                : 'text-hard bg-hard/10'
                            }`}
                          >
                            {problem.difficulty}
                          </span>
                          <span className="text-[10px] text-muted font-mono uppercase">
                            {problem.platform}
                          </span>
                        </div>
                        <h4 className="text-xs font-semibold text-foreground line-clamp-1">
                          {problem.title}
                        </h4>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {(problem.topics || []).slice(0, 2).map((t) => (
                            <span
                              key={t}
                              className="text-[10px] text-muted bg-surface px-1.5 rounded"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-card-edge/50 flex items-center justify-between">
                        <Link
                          to={`/compiler/${problem.id}`}
                          className="btn-primary text-xs px-2.5 py-1 inline-flex items-center gap-1"
                        >
                          <Terminal className="w-3 h-3" />
                          <span>Code</span>
                        </Link>
                        <Link
                          to={`/practice/${problem.id}`}
                          className="text-xs text-muted hover:text-foreground"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-muted border border-dashed border-line rounded-lg">
                  Browse the problem catalog to select more problems to practice.
                </div>
              )}
            </div>
          </Reveal>

          {/* ── Row 3: Recent Activity ─────────────────────────────────── */}
          <Reveal delay={80} y={15}>
            <div className="card-chai p-5 rounded-xl space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
                  <p className="text-xs text-muted mt-0.5">Chronological record of recent submissions and attempts.</p>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs text-accent hover:text-accent-hover font-medium flex items-center gap-1"
                >
                  <span>Detailed analytics</span>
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
                <div className="p-8 text-center text-xs text-muted border border-dashed border-line rounded-lg">
                  No practice attempts logged yet. Run your first solution in the Compiler!
                </div>
              ) : (
                <div className="divide-y divide-card-edge overflow-hidden rounded-lg border border-card-edge">
                  {recentActivity.slice(0, 6).map((activity) => {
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
                                : 'bg-danger/10 text-danger'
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
                                : 'bg-danger/15 text-danger border border-danger/25'
                            }`}
                          >
                            {isSolved ? 'Solved' : 'Struggled'}
                          </span>
                          <Link
                            to={`/compiler/${activity.problemId}`}
                            className="p-1 text-muted hover:text-foreground transition-colors"
                            title="Re-open in Compiler"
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
          </Reveal>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
