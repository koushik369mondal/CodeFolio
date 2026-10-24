import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchTopicAnalytics, fetchAnalyticsSummary } from '../api/analytics';
import { getErrorMessage } from '../utils/errorHandler';
import TopicWeaknessChart from '../components/analytics/TopicWeaknessChart';
import PageHeader from '../components/layout/PageHeader';
import Reveal from '../components/common/Reveal';
import { Cpu, Target, ArrowRight, Sparkles, BookOpen } from 'lucide-react';

const SkillsPage = () => {
  const [topics, setTopics] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [topicRes, summaryRes] = await Promise.all([
        fetchTopicAnalytics(),
        fetchAnalyticsSummary(),
      ]);

      if (topicRes?.success) setTopics(topicRes.data || []);
      if (summaryRes?.success) setSummary(summaryRes.data || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load skills and topic diagnostics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Skills & Diagnostics · CodeFolio';
    loadData();
  }, [loadData]);

  const hasNoData = !loading && topics.length === 0;

  return (
    <div className="space-y-6 pb-8 animate-fade-up">
      <PageHeader
        title="Skills & Diagnostics"
        subtitle="Algorithmic domain mastery, weakness matrix, and skill recommendations."
        icon={Cpu}
        badge={
          topics.length > 0
            ? `${topics.length} Domains Analyzed`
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

      {hasNoData ? (
        <Reveal delay={40}>
          <div className="p-12 text-center rounded-xl card-chai border border-line">
            <div className="w-12 h-12 rounded-xl bg-accent/10 border border-accent/25 flex items-center justify-center mx-auto mb-4 text-accent">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-text">No topic data available yet</h3>
            <p className="text-xs text-muted mt-1.5 max-w-md mx-auto leading-relaxed">
              Solve problems across different categories like Arrays, Dynamic Programming, and Trees to generate detailed topic diagnostic metrics.
            </p>
            <div className="mt-5">
              <Link to="/compiler" className="btn-primary text-xs inline-flex items-center gap-1.5 px-4 py-2">
                <span>Start with foundational problems</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </Reveal>
      ) : (
        <div className="space-y-6">
          <Reveal delay={20}>
            <div className="w-full">
              <TopicWeaknessChart
                topics={topics}
                isLoading={loading}
                error={error}
                onRetry={loadData}
              />
            </div>
          </Reveal>
        </div>
      )}
    </div>
  );
};

export default SkillsPage;
