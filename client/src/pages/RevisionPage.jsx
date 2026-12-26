import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { fetchRevisionQueue } from '../api/analytics';
import { fetchPatternStats, updatePatternProblemProgress } from '../api/patterns';
import { createAttempt } from '../api/attempts';
import { getErrorMessage } from '../utils/errorHandler';
import { useToast } from '../context/ToastContext';
import AttemptForm from '../components/AttemptForm';
import PaginationBar from '../components/ui/PaginationBar';
import {
  Search,
  X,
  Check,
  ExternalLink,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const DIFF_TEXT = {
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
};

const formatDaysAgo = (days) => {
  if (days == null) return '—';
  if (days < 0.5) return 'Today';
  const rounded = Math.round(days);
  return rounded === 1 ? 'Yesterday' : `${rounded}d ago`;
};

const classifyBucket = (score) => {
  if (score >= 3.0) return 'overdue';
  if (score >= 2.0) return 'today';
  return 'upcoming';
};

const RevisionPage = () => {
  useEffect(() => {
    document.title = 'Review · CodeFolio';
  }, []);

  const toast = useToast();
  const [queue, setQueue] = useState([]);
  const [patternStats, setPatternStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [loggingProblem, setLoggingProblem] = useState(null);
  const [bucket, setBucket] = useState('all'); // all | today | overdue | upcoming
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [qRes, pRes] = await Promise.all([
        fetchRevisionQueue().catch(() => null),
        fetchPatternStats().catch(() => null),
      ]);
      if (qRes?.success) setQueue(qRes.data || []);
      if (pRes?.success) setPatternStats(pRes.data || null);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load revision queue.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const handleRefresh = () => loadData();
    window.addEventListener('problem-created', handleRefresh);
    window.addEventListener('pattern-progress-updated', handleRefresh);
    return () => {
      window.removeEventListener('problem-created', handleRefresh);
      window.removeEventListener('pattern-progress-updated', handleRefresh);
    };
  }, [loadData]);

  const counts = useMemo(() => {
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    queue.forEach((item) => {
      const b = classifyBucket(item.priorityScore || 0);
      if (b === 'overdue') overdue++;
      else if (b === 'today') today++;
      else upcoming++;
    });
    return {
      total: queue.length,
      overdue,
      today,
      upcoming,
      completed: patternStats?.everSolvedCount ?? 0,
    };
  }, [queue, patternStats]);

  const filteredQueue = useMemo(() => {
    return queue.filter((item) => {
      if (bucket !== 'all' && classifyBucket(item.priorityScore || 0) !== bucket) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = (item.title || '').toLowerCase().includes(q);
        const matchTopic = (item.topics || []).some((t) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchTopic) return false;
      }
      return true;
    });
  }, [queue, bucket, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [bucket, searchQuery]);

  const paginatedQueue = useMemo(() => {
    if (pageSize === 'all') return filteredQueue;
    const start = (currentPage - 1) * pageSize;
    return filteredQueue.slice(start, start + pageSize);
  }, [filteredQueue, currentPage, pageSize]);

  const handleQuickPass = async (item) => {
    try {
      await createAttempt(item.problemId, {
        status: 'solved',
        timeTakenMinutes: 15,
        notes: 'Recalled via Review Queue.',
        attemptedAt: new Date().toISOString(),
      });
      toast.success(`Reviewed "${item.title}"`);
      window.dispatchEvent(new CustomEvent('problem-created'));
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to record revision.'));
    }
  };

  const handleMarkPatternSolved = async (problemId, title) => {
    try {
      await updatePatternProblemProgress(problemId, { status: 'solved' });
      toast.success(`Marked "${title}" as Solved`);
      window.dispatchEvent(new CustomEvent('pattern-progress-updated'));
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update problem.'));
    }
  };

  const sheetRevisions = patternStats?.upcomingRevisions || [];

  return (
    <div className="space-y-9 animate-fade-up">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
          Review
        </h1>
        <p className="text-sm text-text-secondary">
          Spaced-repetition queue ordered by recall urgency and time since last attempt.
        </p>
      </header>

      {/* Clean Typographic Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-5 py-5 border-y border-line">
        <div>
          <p className="text-xs text-text-secondary">Due Today</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">{isLoading ? '—' : counts.today}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Overdue</p>
          <p className="text-2xl font-semibold text-danger tabular-nums mt-1">{isLoading ? '—' : counts.overdue}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Upcoming</p>
          <p className="text-2xl font-semibold text-text tabular-nums mt-1">{isLoading ? '—' : counts.upcoming}</p>
        </div>
        <div>
          <p className="text-xs text-text-secondary">Pattern Sheet Mastered</p>
          <p className="text-2xl font-semibold text-accent tabular-nums mt-1">{isLoading ? '—' : counts.completed}</p>
        </div>
      </section>

      {/* Pattern Sheet Flagged Revisions */}
      {sheetRevisions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Flagged in Pattern Sheet</h2>
            <Link to="/patterns" className="text-xs font-medium text-accent hover:underline">
              Pattern Sheet
            </Link>
          </div>

          <div className="border-t border-b border-line divide-y divide-line">
            {sheetRevisions.map((prob) => (
              <div key={prob.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0">
                  <span className="text-xs font-mono text-muted tabular-nums">LC {prob.leetcodeNumber}</span>
                  <Link to={`/patterns/${prob.patternSlug}`} className="font-medium text-text hover:text-accent truncate">
                    {prob.title}
                  </Link>
                  <span className="text-xs text-text-secondary truncate">{prob.patternName}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={prob.leetcodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text"
                  >
                    <span>LeetCode</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleMarkPatternSolved(prob.id, prob.title)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark Solved</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Spaced-Repetition Queue */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${counts.total})` },
              { id: 'overdue', label: `Overdue (${counts.overdue})` },
              { id: 'today', label: `Due Today (${counts.today})` },
              { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBucket(tab.id)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  bucket === tab.id ? 'bg-accent text-white' : 'text-text-secondary hover:text-text hover:bg-surface-2'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search review queue…"
              className="input-base h-8 pl-8 pr-7 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-text cursor-pointer"
                aria-label="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="border-t border-line divide-y divide-line">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="py-10 text-center space-y-2 border-t border-line">
            <p className="text-sm text-danger">{error}</p>
            <button type="button" onClick={loadData} className="btn-secondary text-xs">Retry</button>
          </div>
        ) : queue.length === 0 ? (
          <div className="py-14 text-center border-y border-line space-y-2">
            <CheckCircle2 className="w-6 h-6 text-accent mx-auto" />
            <h3 className="text-base font-medium text-text">You're all caught up</h3>
            <p className="text-sm text-text-secondary">
              All practiced problems are within their optimal recall window.
            </p>
            <Link to="/problems" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline pt-2">
              <span>Browse problems</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : filteredQueue.length === 0 ? (
          <div className="py-12 text-center border-y border-line space-y-2">
            <p className="text-sm text-text-secondary">No problems match this filter.</p>
            <button
              type="button"
              onClick={() => {
                setBucket('all');
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset filters</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto border-t border-b border-line">
              <table className="data-table min-w-[680px]">
                <thead>
                  <tr>
                    <th>Problem</th>
                    <th>Difficulty</th>
                    <th>Status</th>
                    <th>Last Attempted</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedQueue.map((item) => {
                    const b = classifyBucket(item.priorityScore || 0);
                    return (
                      <tr key={item.problemId}>
                        <td>
                          <Link
                            to={`/practice/${item.problemId}`}
                            className="font-medium text-text hover:text-accent transition-colors"
                          >
                            {item.title}
                          </Link>
                          {(item.topics || []).length > 0 && (
                            <p className="text-xs text-muted mt-0.5 truncate max-w-sm">
                              {item.topics.slice(0, 3).join(' · ')}
                            </p>
                          )}
                        </td>
                        <td>
                          <span className={`text-xs font-medium capitalize ${DIFF_TEXT[item.difficulty] || 'text-text-secondary'}`}>
                            {item.difficulty}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`text-xs font-medium ${
                              b === 'overdue' ? 'text-danger' : b === 'today' ? 'text-medium' : 'text-text-secondary'
                            }`}
                          >
                            {b === 'overdue' ? 'Overdue' : b === 'today' ? 'Due Today' : 'Upcoming'}
                          </span>
                        </td>
                        <td className="text-xs text-text-secondary tabular-nums">
                          {formatDaysAgo(item.daysSinceLastAttempt)}
                        </td>
                        <td className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => handleQuickPass(item)}
                              className="font-medium text-accent hover:underline cursor-pointer"
                            >
                              Mark recalled
                            </button>
                            <button
                              type="button"
                              onClick={() => setLoggingProblem({ id: item.problemId, title: item.title })}
                              className="text-text-secondary hover:text-text cursor-pointer"
                            >
                              Log
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={currentPage}
              totalItems={filteredQueue.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
              itemLabel="problems"
            />
          </div>
        )}
      </section>

      {loggingProblem && (
        <AttemptForm
          isOpen={Boolean(loggingProblem)}
          onClose={() => setLoggingProblem(null)}
          onSuccess={() => {
            setLoggingProblem(null);
            loadData();
            toast.success('Revision logged');
          }}
          problemId={loggingProblem.id}
          problemTitle={loggingProblem.title}
        />
      )}
    </div>
  );
};

export default RevisionPage;
