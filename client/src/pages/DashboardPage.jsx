import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  fetchAnalyticsSummary,
  fetchTopicAnalytics,
  fetchTrendAnalytics,
  fetchHeatmapAnalytics,
  fetchRevisionQueue,
} from '../api/analytics';
import { getErrorMessage } from '../utils/errorHandler';
import { getRank } from '../utils/profileUtils';

import LeetCodeStatsConsole from '../components/analytics/LeetCodeStatsConsole';
import TopicWeaknessChart from '../components/analytics/TopicWeaknessChart';
import SolveTrendChart from '../components/analytics/SolveTrendChart';
import PracticeHeatmap from '../components/analytics/PracticeHeatmap';
import PracticeStudio from '../components/dashboard/PracticeStudio';
import Badge from '../components/ui/Badge';
import Reveal from '../components/common/Reveal';
import { BarChart3, Globe, Trophy, Flame, TrendingUp, Target, Terminal, CheckCircle2, ArrowRight } from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();

  useEffect(() => {
    document.title = 'Overview · CodeFolio';
    if (window.location.hash === '#skills') {
      setTimeout(() => {
        const el = document.getElementById('skills');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }, []);

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(true);
  const [topicsError, setTopicsError] = useState(null);

  const [trend, setTrend] = useState([]);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [trendError, setTrendError] = useState(null);

  const [heatmap, setHeatmap] = useState([]);
  const [loadingHeatmap, setLoadingHeatmap] = useState(true);
  const [heatmapError, setHeatmapError] = useState(null);

  const [revisionQueue, setRevisionQueue] = useState([]);
  const [loadingRevision, setLoadingRevision] = useState(true);
  const [revisionError, setRevisionError] = useState(null);

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true); setSummaryError(null);
    try { const res = await fetchAnalyticsSummary(); if (res?.success) setSummary(res.data); }
    catch (err) { setSummaryError(getErrorMessage(err, 'Unable to load summary.')); }
    finally { setLoadingSummary(false); }
  }, []);

  const loadTopics = useCallback(async () => {
    setLoadingTopics(true); setTopicsError(null);
    try { const res = await fetchTopicAnalytics(); if (res?.success) setTopics(res.data || []); }
    catch (err) { setTopicsError(getErrorMessage(err, 'Unable to load topics.')); }
    finally { setLoadingTopics(false); }
  }, []);

  const loadTrend = useCallback(async () => {
    setLoadingTrend(true); setTrendError(null);
    try { const res = await fetchTrendAnalytics(); if (res?.success) setTrend(res.data || []); }
    catch (err) { setTrendError(getErrorMessage(err, 'Unable to load trend.')); }
    finally { setLoadingTrend(false); }
  }, []);

  const loadHeatmap = useCallback(async () => {
    setLoadingHeatmap(true); setHeatmapError(null);
    try { const res = await fetchHeatmapAnalytics(); if (res?.success) setHeatmap(res.data || []); }
    catch (err) { setHeatmapError(getErrorMessage(err, 'Unable to load heatmap.')); }
    finally { setLoadingHeatmap(false); }
  }, []);

  const loadRevision = useCallback(async () => {
    setLoadingRevision(true); setRevisionError(null);
    try { const res = await fetchRevisionQueue(); if (res?.success) setRevisionQueue(res.data || []); }
    catch (err) { setRevisionError(getErrorMessage(err, 'Unable to load revision queue.')); }
    finally { setLoadingRevision(false); }
  }, []);

  useEffect(() => {
    loadSummary(); loadTopics(); loadTrend(); loadHeatmap(); loadRevision();
  }, [loadSummary, loadTopics, loadTrend, loadHeatmap, loadRevision]);

  useEffect(() => {
    const handleProblemCreated = () => {
      loadSummary(); loadTopics(); loadTrend(); loadHeatmap(); loadRevision();
    };
    window.addEventListener('problem-created', handleProblemCreated);
    return () => window.removeEventListener('problem-created', handleProblemCreated);
  }, [loadSummary, loadTopics, loadTrend, loadHeatmap, loadRevision]);

  const hasZeroData = !loadingSummary && summary && summary.totalProblems === 0 && summary.totalAttempts === 0;
  const solveRate = summary?.totalAttempts > 0
    ? Math.round((summary.solvedAttempts / summary.totalAttempts) * 100) : 0;
  const solvedPct = summary?.totalProblems > 0
    ? Math.round((summary.solvedProblems / summary.totalProblems) * 100) : 0;

  // Greeting based on time of day
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = user?.name?.split(' ')[0] || 'Coder';

  const rank = useMemo(() => getRank(summary?.solvedProblems ?? 0), [summary?.solvedProblems]);

  return (
    <div className="space-y-6 pb-6 animate-fade-up">
      {/* Modern Developer Cockpit Hero Header */}
      <Reveal delay={0} y={12}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-line">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text">
                {greeting}, <span className="text-gradient-accent">{firstName}</span>
              </h1>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border backdrop-blur-sm"
                style={{
                  color: rank.color,
                  borderColor: `${rank.color}35`,
                  background: `${rank.color}14`,
                }}
              >
                {rank.Icon && <rank.Icon className="w-3.5 h-3.5" />}
                <span>{rank.label}</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-mono bg-surface-2/80 border border-line text-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>workspace::active</span>
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-1">
              Deterministic spaced repetition, velocity tracking, and algorithmic mastery.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              to="/profile?tab=platforms"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-2 hover:bg-surface-3 border border-line hover:border-accent/40 text-xs text-text-secondary hover:text-text font-medium transition-all group shadow-xs"
              title="Manage connected coding platforms & auto-sync"
            >
              <Globe className="w-3.5 h-3.5 text-accent" />
              <span>Platform Sync</span>
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-accent/15 text-accent border border-accent/25">
                4 HUBS
              </span>
            </Link>

            {revisionQueue.length > 0 && (
              <Link
                to="/revision"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-accent/10 border border-accent/30 hover:bg-accent/18 text-xs text-text font-medium transition-all group shadow-[0_0_12px_rgba(245,158,11,0.15)]"
              >
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                <span className="font-bold text-accent font-mono tabular-nums">{revisionQueue.length}</span>
                <span className="text-accent font-semibold">revisions due</span>
                <ArrowRight className="w-3.5 h-3.5 text-accent group-hover:translate-x-0.5 transition-transform" />
              </Link>
            )}
          </div>
        </div>
      </Reveal>

      {/* Interactive Developer Terminal Ribbon */}
      <Reveal delay={20} y={8}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-surface-2/60 border border-line font-mono text-xs text-text-secondary select-none shadow-sm backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="text-emerald-400 font-bold">dev@codefolio:~$</span>
            <span className="text-text font-medium">status --profile active --recall</span>
            <span className="w-1.5 h-3.5 bg-accent animate-pulse inline-block" />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted">
            <span className="hidden md:inline">runtime: v2.4</span>
            <span className="hidden sm:inline">branch: main</span>
            <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
              <span>telemetry::synced</span>
            </span>
          </div>
        </div>
      </Reveal>

      {/* Developer HUD Metric Tiles */}
      {!hasZeroData && summary && (
        <Reveal delay={40} y={10}>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* HUD 1: Total Solved */}
            <div className="panel p-3.5 sm:p-4 rounded-xl border border-line flex flex-col justify-between group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted font-medium">Mastery</span>
                <div className="w-7 h-7 rounded-lg bg-accent/12 border border-accent/25 flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                  <Trophy className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono tracking-tight text-text tabular-nums">
                    {summary.solvedProblems ?? 0}
                  </span>
                  <span className="text-xs font-mono text-muted">/ {summary.totalProblems ?? 0}</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-1.5">
                  <span>Catalog Progress</span>
                  <span className="font-mono font-semibold text-accent">{solvedPct}%</span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5 border border-line/60">
                  <div
                    className="h-full bg-gradient-to-r from-accent to-amber-300 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(4, solvedPct))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* HUD 2: Consistency Streak */}
            <div className="panel p-3.5 sm:p-4 rounded-xl border border-line flex flex-col justify-between group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted font-medium">Streak</span>
                <div className="w-7 h-7 rounded-lg bg-orange-500/12 border border-orange-500/25 flex items-center justify-center text-orange-400 group-hover:scale-110 transition-transform">
                  <Flame className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono tracking-tight text-text tabular-nums">
                    {summary.currentStreak ?? 1}
                  </span>
                  <span className="text-xs font-mono text-muted">Days</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-1.5">
                  <span>Record</span>
                  <span className="font-mono font-semibold text-orange-400">
                    {summary.longestStreak ?? 1}d best
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5 border border-line/60">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, Math.max(12, ((summary.currentStreak || 1) / Math.max(summary.longestStreak || 1, 1)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* HUD 3: Solve Velocity */}
            <div className="panel p-3.5 sm:p-4 rounded-xl border border-line flex flex-col justify-between group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted font-medium">Accuracy</span>
                <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono tracking-tight text-text tabular-nums">
                    {solveRate}%
                  </span>
                  <span className="text-xs font-mono text-muted">Pass</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-1.5">
                  <span>Total Attempts</span>
                  <span className="font-mono font-semibold text-emerald-400">
                    {summary.totalAttempts ?? 0} runs
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5 border border-line/60">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, solveRate))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* HUD 4: Spaced Recall Queue */}
            <div className="panel p-3.5 sm:p-4 rounded-xl border border-line flex flex-col justify-between group">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-mono uppercase tracking-wider text-muted font-medium">Recall</span>
                <div className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition-transform">
                  <Target className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2.5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold font-mono tracking-tight text-text tabular-nums">
                    {revisionQueue.length}
                  </span>
                  <span className="text-xs font-mono text-muted">Ready</span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted mt-1.5">
                  <span>Spaced Review</span>
                  <span className="font-mono font-semibold text-cyan-400">
                    {revisionQueue.length === 0 ? 'Up to date' : 'Active review'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-surface-2 rounded-full overflow-hidden mt-1.5 border border-line/60">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-sky-300 rounded-full transition-all duration-500"
                    style={{ width: revisionQueue.length === 0 ? '100%' : '60%' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* Zero state vs Unified Dashboard Grid */}
      {hasZeroData ? (
        <Reveal delay={100}>
          <div className="bg-surface rounded-xl border border-dashed border-line p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4 text-accent">
              <BarChart3 className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-text">Nothing to show yet</h2>
            <p className="text-xs text-muted mt-2 max-w-sm mx-auto leading-relaxed">
              Add your first problem and log practice sessions to unlock analytics.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-5">
              <Link to="/problems?new=1" className="btn-primary inline-flex text-xs">
                Add your first problem
              </Link>
              <Link to="/profile?tab=platforms" className="btn-secondary inline-flex items-center gap-1.5 text-xs">
                <Globe className="w-3.5 h-3.5 text-accent" />
                <span>Sync from Platforms</span>
              </Link>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-6">
          {/* Row 1: The Studio Split — Left: LeetCode Performance Console | Right: Practice Studio */}
          <Reveal delay={60} y={16}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
              {/* Left Pillar (col-span-5): LeetCode Solved & Momentum Console */}
              <div className="lg:col-span-5 xl:col-span-5 flex flex-col h-full">
                <LeetCodeStatsConsole
                  summary={summary}
                  isLoading={loadingSummary}
                  solveRate={solveRate}
                  heatmapData={heatmap}
                />
              </div>

              {/* Right Pillar (col-span-7): Unified Practice Studio */}
              <div className="lg:col-span-7 xl:col-span-7 flex flex-col h-full">
                <PracticeStudio
                  queue={revisionQueue}
                  isLoadingQueue={loadingRevision}
                  queueError={revisionError}
                  onRetryQueue={loadRevision}
                />
              </div>
            </div>
          </Reveal>

          {/* Row 2: Full-Width Practice Consistency & Rhythm Activity Center */}
          <Reveal delay={120} y={20}>
            <div className="w-full">
              <PracticeHeatmap
                heatmapData={heatmap}
                isLoading={loadingHeatmap}
                error={heatmapError}
                onRetry={loadHeatmap}
              />
            </div>
          </Reveal>

          {/* Row 3: Solve Velocity Timeline (Full-Width, Non-Repetitive) */}
          <Reveal delay={140} y={20}>
            <div className="w-full">
              <SolveTrendChart
                trendData={trend}
                isLoading={loadingTrend}
                error={trendError}
                onRetry={loadTrend}
              />
            </div>
          </Reveal>

          {/* Row 4: Full-Width Topic Mastery & Diagnostics Matrix (Skills) */}
          <Reveal delay={160} y={20}>
            <div id="skills" className="w-full scroll-mt-20">
              <TopicWeaknessChart
                topics={topics}
                isLoading={loadingTopics}
                error={topicsError}
                onRetry={loadTopics}
              />
            </div>
          </Reveal>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
