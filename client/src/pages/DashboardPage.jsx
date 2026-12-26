import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchAnalyticsSummary, fetchRecentActivity } from '../api/analytics';
import { fetchProblemRecommendations } from '../api/problems';
import { fetchPatternStats } from '../api/patterns';
import { getErrorMessage } from '../utils/errorHandler';
import { getRank } from '../utils/profileUtils';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
} from 'lucide-react';

const DIFF_TEXT = {
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
};

const DashboardPage = () => {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [patternStats, setPatternStats] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [sumRes, recRes, actRes, patRes] = await Promise.all([
        fetchAnalyticsSummary().catch(() => null),
        fetchProblemRecommendations().catch(() => null),
        fetchRecentActivity().catch(() => null),
        fetchPatternStats().catch(() => null),
      ]);

      if (sumRes?.success) setSummary(sumRes.data);
      if (recRes?.success) setRecommendations(recRes.data || null);
      if (actRes?.success) setRecentActivity(actRes.data || []);
      if (patRes?.success) setPatternStats(patRes.data || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Overview · CodeFolio';
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleUpdate = () => loadData();
    window.addEventListener('problem-created', handleUpdate);
    window.addEventListener('pattern-progress-updated', handleUpdate);
    return () => {
      window.removeEventListener('problem-created', handleUpdate);
      window.removeEventListener('pattern-progress-updated', handleUpdate);
    };
  }, [loadData]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Developer';

  const catalogSolved = summary?.solvedProblems ?? 0;
  const patternSolved = patternStats?.problemsSolved ?? 0;
  const patternTotal = patternStats?.totalProblems ?? 112;
  const patternPct = patternStats?.completionPercentage ?? 0;
  const totalSolvedDisplay = Math.max(catalogSolved, patternSolved);
  const rank = useMemo(() => getRank(totalSolvedDisplay), [totalSolvedDisplay]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const catalogSolvedToday = recentActivity.filter(
    (a) => a.attemptedAt && a.attemptedAt.slice(0, 10) === todayStr && a.status === 'solved'
  ).length;
  const solvedTodayCount = Math.max(catalogSolvedToday, patternStats?.solvedTodayCount ?? 0);
  const dailyTarget = user?.goals?.dailyTarget || 4;
  const dailyPct = Math.min(100, Math.round((solvedTodayCount / dailyTarget) * 100));

  const dailyFocus = recommendations?.dailyFocus;
  const continuePattern = patternStats?.continuePattern;
  const weeklyActivity = patternStats?.weeklyActivity || [];
  const maxWeeklyCount = Math.max(...weeklyActivity.map((d) => d.count), 1);
  const upcomingRevisions = patternStats?.upcomingRevisions || [];
  const categorySummary = (patternStats?.categorySummary || []).slice(0, 6);

  return (
    <div className="space-y-10 animate-fade-up">
      {/* Top Greeting */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-accent mb-1">
            {rank.label}
          </p>
          <h1 className="text-[28px] sm:text-[30px] font-semibold tracking-tight text-text leading-tight">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Consistent daily practice builds lasting problem-solving intuition.
          </p>
        </div>

        <Link
          to={continuePattern ? `/patterns/${continuePattern.slug}` : '/patterns'}
          className="btn-primary self-start sm:self-auto"
        >
          <span>Continue Learning</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </header>

      {error && (
        <div className="py-3 px-4 rounded-lg bg-danger/10 text-danger text-sm flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadData} className="underline cursor-pointer">Retry</button>
        </div>
      )}

      {/* Typography-First Key Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 py-6 border-y border-line">
        <div>
          <p className="text-xs text-text-secondary">Problems Solved</p>
          <p className="text-[28px] font-semibold text-text tabular-nums leading-tight mt-1.5">
            {loading ? '—' : catalogSolved}
          </p>
          <p className="text-xs text-muted mt-1 tabular-nums">
            {patternSolved} / {patternTotal} in Pattern Sheet
          </p>
        </div>

        <div>
          <p className="text-xs text-text-secondary">Current Streak</p>
          <p className="text-[28px] font-semibold text-text tabular-nums leading-tight mt-1.5">
            {loading ? '—' : summary?.currentStreak ?? 0}
            <span className="text-sm font-normal text-text-secondary ml-1">days</span>
          </p>
          <p className="text-xs text-muted mt-1 tabular-nums">
            Best streak: {summary?.longestStreak ?? 0} days
          </p>
        </div>

        <div>
          <p className="text-xs text-text-secondary">Daily Goal</p>
          <p className="text-[28px] font-semibold text-text tabular-nums leading-tight mt-1.5">
            {loading ? '—' : solvedTodayCount}
            <span className="text-sm font-normal text-muted ml-1">/ {dailyTarget}</span>
          </p>
          <div className="w-full max-w-[140px] h-1 bg-surface-3 rounded-full overflow-hidden mt-2">
            <div className="h-full bg-accent rounded-full transition-all duration-300" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>

        <div>
          <p className="text-xs text-text-secondary">Overall Progress</p>
          <p className="text-[28px] font-semibold text-accent tabular-nums leading-tight mt-1.5">
            {loading ? '—' : `${patternPct}%`}
          </p>
          <p className="text-xs text-muted mt-1 tabular-nums">
            {patternStats?.patternsCompleted ?? 0} of 56 patterns done
          </p>
        </div>
      </section>

      {/* Main Two-Column Section: Continue Learning + Recommended Problem */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">
        {/* Continue Learning */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Continue Learning</h2>
            <Link to="/sheets" className="text-xs font-medium text-accent hover:underline">
              All sheets
            </Link>
          </div>

          {continuePattern ? (
            <div className="p-5 rounded-xl bg-surface-2 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-text-secondary">
                    Pattern {String(continuePattern.patternNumber).padStart(2, '0')} · {continuePattern.category} · Day {continuePattern.scheduledDay}
                  </p>
                  <h3 className="text-[17px] font-semibold text-text mt-1">
                    {continuePattern.name}
                  </h3>
                </div>
                <span className="text-xs font-medium text-accent tabular-nums shrink-0">
                  {continuePattern.solvedCount}/{continuePattern.totalProblems}
                </span>
              </div>

              <div className="w-full h-1 bg-surface-3 rounded-full overflow-hidden">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-300"
                  style={{ width: `${continuePattern.completionPercentage}%` }}
                />
              </div>

              {continuePattern.nextProblem && (
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                  <div className="min-w-0">
                    <p className="text-[11px] text-muted">Next up · LC {continuePattern.nextProblem.leetcodeNumber}</p>
                    <p className="text-sm font-medium text-text truncate">{continuePattern.nextProblem.title}</p>
                  </div>
                  <a
                    href={continuePattern.nextProblem.leetcodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                  >
                    <span>Solve</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-sm text-text-secondary border-t border-line">
              Loading your next pattern…
            </div>
          )}
        </div>

        {/* Recommended Problem */}
        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Recommended Problem</h2>
            <Link to="/compiler" className="text-xs font-medium text-accent hover:underline">
              Open compiler
            </Link>
          </div>

          {dailyFocus ? (
            <div className="p-5 rounded-xl bg-surface-2 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`text-xs font-medium capitalize ${DIFF_TEXT[dailyFocus.difficulty] || 'text-text-secondary'}`}>
                    {dailyFocus.difficulty} · Recall focus
                  </p>
                  <h3 className="text-[17px] font-semibold text-text mt-1">{dailyFocus.title}</h3>
                </div>
              </div>

              <p className="text-sm text-text-secondary leading-relaxed">
                Selected based on your spaced-repetition schedule and recent topic accuracy.
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-line">
                <span className="text-xs text-muted truncate">
                  {(dailyFocus.topics || []).slice(0, 3).join(' · ') || 'Core practice'}
                </span>
                <Link
                  to={dailyFocus.id ? `/compiler/${dailyFocus.id}` : '/compiler'}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                >
                  <span>Start solving</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-surface-2 space-y-2">
              <p className="text-sm font-medium text-text">No recommendation yet</p>
              <p className="text-sm text-text-secondary">
                Log a practice attempt or open the Compiler to start building your personalized queue.
              </p>
              <Link to="/daily-practice" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline pt-1">
                <span>Try today's Daily Practice</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Secondary Two-Column Section: Weekly Activity + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-2">
        {/* Weekly Practice Activity (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Weekly Activity</h2>
            <span className="text-xs text-muted tabular-nums">
              {weeklyActivity.reduce((s, d) => s + d.count, 0)} updates
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-32 pt-4 pb-2 border-b border-line">
            {weeklyActivity.map((day) => {
              const hPct = day.count > 0 ? Math.max(18, Math.round((day.count / maxWeeklyCount) * 100)) : 0;
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center h-full justify-end gap-2"
                  title={`${day.date}: ${day.count}`}
                >
                  <span className="text-[11px] text-muted tabular-nums h-4">
                    {day.count > 0 ? day.count : ''}
                  </span>
                  <div className="w-full max-w-[24px] h-16 rounded-md bg-surface-2 flex items-end overflow-hidden">
                    {hPct > 0 && (
                      <div
                        className="w-full bg-accent rounded-md transition-all duration-300"
                        style={{ height: `${hPct}%` }}
                      />
                    )}
                  </div>
                  <span className="text-[11px] text-text-secondary">{day.label}</span>
                </div>
              );
            })}
          </div>

          {/* Upcoming Revisions (compact list below weekly chart) */}
          {upcomingRevisions.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-text">Needs Revision</h3>
                <Link to="/review" className="text-xs text-accent hover:underline">Review queue</Link>
              </div>
              <div className="divide-y divide-line">
                {upcomingRevisions.slice(0, 3).map((p) => (
                  <Link
                    key={p.id}
                    to={`/patterns/${p.patternSlug}`}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-accent transition-colors"
                  >
                    <span className="truncate">{p.title}</span>
                    <span className="text-xs text-muted shrink-0 font-mono">LC {p.leetcodeNumber}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Recent Activity (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Recent Activity</h2>
            <Link to="/analytics" className="text-xs font-medium text-accent hover:underline">
              Full analytics
            </Link>
          </div>

          {loading ? (
            <div className="divide-y divide-line border-t border-line">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="py-4 h-12 animate-pulse" />
              ))}
            </div>
          ) : recentActivity.length === 0 ? (
            <div className="py-12 text-center text-sm text-text-secondary border-t border-line">
              No recent attempts yet. Your solved and attempted problems will appear here.
            </div>
          ) : (
            <div className="border-t border-b border-line divide-y divide-line">
              {recentActivity.slice(0, 6).map((activity) => {
                const isSolved = activity.status === 'solved';
                return (
                  <div
                    key={activity.id}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-surface-2/60 transition-colors px-2 -mx-2 rounded-lg"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isSolved ? (
                        <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-medium shrink-0" />
                      )}
                      <div className="min-w-0">
                        <Link
                          to={`/compiler/${activity.problemId}`}
                          className="text-sm font-medium text-text hover:text-accent truncate block transition-colors"
                        >
                          {activity.title}
                        </Link>
                        <p className="text-xs text-muted capitalize">
                          {activity.difficulty} · {activity.attemptedAt ? new Date(activity.attemptedAt).toLocaleDateString() : 'Recently'}
                        </p>
                      </div>
                    </div>

                    <span className={`text-xs font-medium shrink-0 ${isSolved ? 'text-accent' : 'text-medium'}`}>
                      {isSolved ? 'Solved' : 'Attempted'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pattern Summary Mini-bars */}
          {categorySummary.length > 0 && (
            <div className="pt-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-text">Pattern Categories</h3>
                <Link to="/patterns" className="text-xs text-text-secondary hover:text-accent">All 56 patterns</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
                {categorySummary.map((cat) => (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary truncate">{cat.category}</span>
                      <span className="text-text font-medium tabular-nums">{cat.solved}/{cat.total}</span>
                    </div>
                    <div className="w-full h-1 bg-surface-3 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${cat.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
