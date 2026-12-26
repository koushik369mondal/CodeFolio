import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAnalyticsSummary,
  fetchTrendAnalytics,
  fetchHeatmapAnalytics,
} from '../api/analytics';
import { fetchPatternStats } from '../api/patterns';
import { getErrorMessage } from '../utils/errorHandler';
import PageHeader from '../components/layout/PageHeader';
import SubNavTabs, { ANALYTICS_TABS } from '../components/layout/SubNavTabs';
import PracticeHeatmap from '../components/analytics/PracticeHeatmap';
import SolveTrendChart from '../components/analytics/SolveTrendChart';
import { ArrowRight } from 'lucide-react';

const AnalyticsPage = () => {
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const [trend, setTrend] = useState([]);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [trendError, setTrendError] = useState(null);

  const [heatmap, setHeatmap] = useState([]);
  const [loadingHeatmap, setLoadingHeatmap] = useState(true);
  const [heatmapError, setHeatmapError] = useState(null);

  const [patternStats, setPatternStats] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoadingSummary(true);
      setLoadingTrend(true);
      setLoadingHeatmap(true);

      const [summaryRes, trendRes, heatmapRes, patRes] = await Promise.all([
        fetchAnalyticsSummary().catch(() => null),
        fetchTrendAnalytics().catch(() => null),
        fetchHeatmapAnalytics().catch(() => null),
        fetchPatternStats().catch(() => null),
      ]);

      if (summaryRes?.success) setSummary(summaryRes.data);
      if (trendRes?.success) setTrend(trendRes.data || []);
      if (heatmapRes?.success) setHeatmap(heatmapRes.data || []);
      if (patRes?.success) setPatternStats(patRes.data || null);
    } catch (err) {
      setTrendError(getErrorMessage(err, 'Failed to load trend analytics'));
      setHeatmapError(getErrorMessage(err, 'Failed to load heatmap'));
    } finally {
      setLoadingSummary(false);
      setLoadingTrend(false);
      setLoadingHeatmap(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Analytics · CodeFolio';
    loadData();
  }, [loadData]);

  const diffBreakdown = summary?.difficultyBreakdown || [];
  const easy = diffBreakdown.find((d) => d.difficulty === 'easy') || { solved: 0, count: 0 };
  const med = diffBreakdown.find((d) => d.difficulty === 'medium') || { solved: 0, count: 0 };
  const hard = diffBreakdown.find((d) => d.difficulty === 'hard') || { solved: 0, count: 0 };

  const hasZeroData =
    !loadingSummary &&
    summary &&
    summary.totalProblems === 0 &&
    summary.totalAttempts === 0 &&
    (patternStats?.problemsSolved ?? 0) === 0;

  return (
    <div className="space-y-9 animate-fade-up">
      <div className="space-y-4">
        <PageHeader
          title="Analytics"
          subtitle="Track solving velocity, consistency, and pattern completion."
          actions={
            <Link to="/sheets" className="btn-outline !h-9 text-xs">
              <span>Sheets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
        <SubNavTabs items={ANALYTICS_TABS} />
      </div>

      {/* Clean Key Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-5 py-5 border-y border-line">
        <div>
          <p className="text-xs text-text-secondary">Problems Solved</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">
            {loadingSummary ? '—' : summary?.solvedProblems ?? 0}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Pattern Completion</p>
          <p className="text-2xl font-semibold text-accent tabular-nums mt-1">
            {patternStats ? `${patternStats.completionPercentage}%` : '—'}
          </p>
          <p className="text-xs text-muted mt-0.5 tabular-nums">
            {patternStats?.problemsSolved ?? 0} / {patternStats?.totalProblems ?? 112}
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Practice Streak</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">
            {loadingSummary ? '—' : summary?.currentStreak ?? 0}
            <span className="text-sm font-normal text-text-secondary ml-1">days</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Difficulty Split</p>
          <div className="flex items-baseline gap-3 text-sm font-medium tabular-nums mt-2">
            <span className="text-easy">{easy.solved}E</span>
            <span className="text-medium">{med.solved}M</span>
            <span className="text-hard">{hard.solved}H</span>
          </div>
        </div>
      </section>

      {hasZeroData ? (
        <div className="py-16 text-center border-b border-line space-y-2">
          <h3 className="text-base font-medium text-text">No practice activity yet</h3>
          <p className="text-sm text-text-secondary max-w-md mx-auto">
            Solve problems in the Compiler or mark progress in the Pattern Sheet to see your trends here.
          </p>
          <div className="pt-3">
            <Link to="/patterns" className="btn-primary text-xs">
              Start Pattern Sheet
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-9">
          {/* Consistency Heatmap */}
          <PracticeHeatmap
            heatmapData={heatmap}
            isLoading={loadingHeatmap}
            error={heatmapError}
            onRetry={loadData}
          />

          {/* Solving Trend */}
          <SolveTrendChart
            trendData={trend}
            isLoading={loadingTrend}
            error={trendError}
            onRetry={loadData}
          />

          {/* Category Progress List */}
          {patternStats && (patternStats.categorySummary || []).length > 0 && (
            <section className="space-y-4 pt-2">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold text-text">Pattern Completion by Category</h2>
                <Link to="/patterns" className="text-xs font-medium text-accent hover:underline">
                  View sheet
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4 pt-2 border-t border-line">
                {patternStats.categorySummary.map((cat) => (
                  <div key={cat.category} className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-text truncate">{cat.category}</span>
                      <span className="text-xs text-text-secondary tabular-nums shrink-0">
                        {cat.solved}/{cat.total}
                      </span>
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
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
