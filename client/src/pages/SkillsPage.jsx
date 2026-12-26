import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchTopicAnalytics } from '../api/analytics';
import { fetchPatternStats } from '../api/patterns';
import { getErrorMessage } from '../utils/errorHandler';
import PageHeader from '../components/layout/PageHeader';
import SubNavTabs, { ANALYTICS_TABS } from '../components/layout/SubNavTabs';
import { ArrowRight } from 'lucide-react';

const SkillsPage = () => {
  const [topics, setTopics] = useState([]);
  const [patternStats, setPatternStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [topicRes, patRes] = await Promise.all([
        fetchTopicAnalytics().catch(() => null),
        fetchPatternStats().catch(() => null),
      ]);
      if (topicRes?.success) setTopics(topicRes.data || []);
      if (patRes?.success) setPatternStats(patRes.data || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load skill diagnostics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Skills · CodeFolio';
    loadData();
  }, [loadData]);

  const categories = patternStats?.categorySummary || [];
  const weakTopics = [...topics].filter((t) => (t.struggleRatio || 0) >= 0.35).sort((a, b) => b.struggleRatio - a.struggleRatio);
  const strongTopics = [...topics].filter((t) => (t.struggleRatio || 0) < 0.35).sort((a, b) => a.struggleRatio - b.struggleRatio);
  const suggestedRevisions = patternStats?.upcomingRevisions || [];

  const isEmpty = !loading && topics.length === 0 && categories.length === 0;

  return (
    <div className="space-y-9 animate-fade-up">
      <div className="space-y-4">
        <PageHeader
          title="Skills"
          subtitle="Category-wise mastery, weak patterns, and suggested revisions."
          actions={
            <Link to="/sheets" className="btn-outline !h-9 text-xs">
              <span>Sheets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          }
        />
        <SubNavTabs items={ANALYTICS_TABS} />
      </div>

      {error && (
        <div className="py-6 text-sm text-danger border-y border-line flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadData} className="underline cursor-pointer">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 bg-surface-2 rounded" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="py-16 text-center border-y border-line space-y-2">
          <p className="text-base font-medium text-text">No skill data yet</p>
          <p className="text-sm text-text-secondary">
            Practice problems across topics to see your strengths and focus areas.
          </p>
        </div>
      ) : (
        <>
          {/* Category-wise Mastery */}
          {categories.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-text">Category Mastery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-5 py-5 border-y border-line">
                {categories.map((cat) => (
                  <div key={cat.category} className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-text truncate">{cat.category}</span>
                      <span className="text-xs text-text-secondary tabular-nums shrink-0">
                        {cat.percentage}% · {cat.solved}/{cat.total}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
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

          {/* Weak vs Strong Topics */}
          {topics.length > 0 && (
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-text">Needs Attention</h2>
                {weakTopics.length === 0 ? (
                  <p className="text-sm text-text-secondary py-6 border-t border-line">
                    No high-struggle topics detected right now.
                  </p>
                ) : (
                  <div className="border-t border-b border-line divide-y divide-line">
                    {weakTopics.map((t) => (
                      <Link
                        key={t.topic}
                        to={`/practice?topic=${encodeURIComponent(t.topic)}`}
                        className="flex items-center justify-between py-3 text-sm hover:text-accent transition-colors"
                      >
                        <span className="font-medium text-text">{t.topic}</span>
                        <span className="text-xs text-danger tabular-nums">
                          {Math.round(t.struggleRatio * 100)}% struggle · {t.totalAttempts} tries
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-semibold text-text">Strong Topics</h2>
                {strongTopics.length === 0 ? (
                  <p className="text-sm text-text-secondary py-6 border-t border-line">
                    Keep practicing to build strong topic mastery.
                  </p>
                ) : (
                  <div className="border-t border-b border-line divide-y divide-line">
                    {strongTopics.map((t) => (
                      <Link
                        key={t.topic}
                        to={`/practice?topic=${encodeURIComponent(t.topic)}`}
                        className="flex items-center justify-between py-3 text-sm hover:text-accent transition-colors"
                      >
                        <span className="font-medium text-text">{t.topic}</span>
                        <span className="text-xs text-accent tabular-nums">
                          {Math.round((1 - t.struggleRatio) * 100)}% accuracy · {t.totalAttempts} tries
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Suggested Revisions */}
          {suggestedRevisions.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-lg font-semibold text-text">Suggested Revision</h2>
                <Link to="/review" className="text-xs font-medium text-accent hover:underline">Open Review</Link>
              </div>
              <div className="border-t border-b border-line divide-y divide-line">
                {suggestedRevisions.map((p) => (
                  <Link
                    key={p.id}
                    to={`/patterns/${p.patternSlug}`}
                    className="flex items-center justify-between py-3 text-sm hover:text-accent transition-colors"
                  >
                    <span className="truncate font-medium text-text">{p.title}</span>
                    <span className="text-xs text-muted shrink-0 ml-4">{p.patternName}</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default SkillsPage;
