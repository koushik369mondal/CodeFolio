import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchAnalyticsSummary,
  fetchTrendAnalytics,
  fetchHeatmapAnalytics,
} from '../api/analytics';
import { getErrorMessage } from '../utils/errorHandler';
import PageHeader from '../components/layout/PageHeader';
import PracticeHeatmap from '../components/analytics/PracticeHeatmap';
import SolveTrendChart from '../components/analytics/SolveTrendChart';
import LeetCodeStatsConsole from '../components/analytics/LeetCodeStatsConsole';
import Reveal from '../components/common/Reveal';
import { BarChart3, TrendingUp, Calendar, ArrowRight } from 'lucide-react';

const AnalyticsPage = () => {
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);

  const [trend, setTrend] = useState([]);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [trendError, setTrendError] = useState(null);

  const [heatmap, setHeatmap] = useState([]);
  const [loadingHeatmap, setLoadingHeatmap] = useState(true);
  const [heatmapError, setHeatmapError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoadingSummary(true);
      setLoadingTrend(true);
      setLoadingHeatmap(true);

      const [summaryRes, trendRes, heatmapRes] = await Promise.all([
        fetchAnalyticsSummary(),
        fetchTrendAnalytics(),
        fetchHeatmapAnalytics(),
      ]);

      if (summaryRes?.success) setSummary(summaryRes.data);
      if (trendRes?.success) setTrend(trendRes.data || []);
      if (heatmapRes?.success) setHeatmap(heatmapRes.data || []);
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
    document.title = 'Analytics & Velocity · CodeFolio';
    loadData();
  }, [loadData]);

  const hasZeroData =
    !loadingSummary &&
    summary &&
    summary.totalProblems === 0 &&
    summary.totalAttempts === 0;

  const solveRate =
    summary?.totalAttempts > 0
      ? Math.round((summary.solvedAttempts / summary.totalAttempts) * 100)
      : 0;

  return (
    <div className="space-y-6 pb-8 animate-fade-up">
      <PageHeader
        title="Activity & Velocity"
        subtitle="Long-term consistency rhythms, solving velocity, and accuracy metrics."
        icon={BarChart3}
        badge={
          summary?.totalAttempts > 0
            ? `${summary.totalAttempts} Submissions Logged`
            : null
        }
        actions={
          <Link
            to="/compiler"
            className="btn-primary text-xs inline-flex items-center gap-1.5 px-3 py-1.5"
          >
            <span>Practice in Compiler</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {hasZeroData ? (
        <Reveal delay={40}>
          <div className="p-12 text-center rounded-xl card-chai border border-line">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center mx-auto mb-4 text-accent">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-text">No activity recorded yet</h3>
            <p className="text-xs text-muted mt-1.5 max-w-md mx-auto leading-relaxed">
              Complete problem attempts and practice sessions to generate your consistency heatmap and solving velocity trends.
            </p>
            <div className="mt-5">
              <Link to="/compiler" className="btn-primary text-xs inline-flex items-center gap-1.5 px-4 py-2">
                <span>Open Compiler</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-6">
          {/* Top Console */}
          <Reveal delay={20} y={10}>
            <div className="w-full">
              <LeetCodeStatsConsole
                summary={summary}
                isLoading={loadingSummary}
                solveRate={solveRate}
                heatmapData={heatmap}
              />
            </div>
          </Reveal>

          {/* Consistency Heatmap */}
          <Reveal delay={40} y={15}>
            <div className="w-full">
              <PracticeHeatmap
                heatmapData={heatmap}
                isLoading={loadingHeatmap}
                error={heatmapError}
                onRetry={loadData}
              />
            </div>
          </Reveal>

          {/* Velocity Trend Chart */}
          <Reveal delay={60} y={15}>
            <div className="w-full">
              <SolveTrendChart
                trendData={trend}
                isLoading={loadingTrend}
                error={trendError}
                onRetry={loadData}
              />
            </div>
          </Reveal>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
