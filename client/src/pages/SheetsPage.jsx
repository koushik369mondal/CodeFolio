import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchSheets } from '../api/sheets';
import { getErrorMessage } from '../utils/errorHandler';
import SubNavTabs, { SHEETS_TABS } from '../components/layout/SubNavTabs';
import { ArrowRight, AlertCircle, BookOpen } from 'lucide-react';

const PLANNED_SHEETS = [
  'Blind 75',
  'NeetCode 150',
  'Striver A2Z DSA Sheet',
  'SQL Interview Sheet',
  'JavaScript Interview Sheet',
  'System Design Sheet',
];

const SheetsPage = () => {
  const [sheets, setSheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSheets = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchSheets();
      if (res?.success) {
        setSheets(res.data || []);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load learning sheets.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Sheets · CodeFolio';
    loadSheets();
  }, [loadSheets]);

  useEffect(() => {
    const handleUpdate = () => loadSheets();
    window.addEventListener('pattern-progress-updated', handleUpdate);
    return () => window.removeEventListener('pattern-progress-updated', handleUpdate);
  }, [loadSheets]);

  return (
    <div className="space-y-7 animate-fade-up">
      {/* Header + Secondary Tabs */}
      <div className="space-y-4">
        <header>
          <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
            Sheets
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Structured, progress-tracked practice sheets across core interview topics.
          </p>
        </header>

        <SubNavTabs items={SHEETS_TABS} />
      </div>

      {/* Error */}
      {error && !loading && (
        <div className="py-10 text-center space-y-2 border-b border-line">
          <AlertCircle className="w-5 h-5 text-danger mx-auto" />
          <p className="text-sm text-danger">{error}</p>
          <button type="button" onClick={loadSheets} className="btn-secondary text-xs mt-1">
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="divide-y divide-line border-b border-line">
          {[1, 2].map((i) => (
            <div key={i} className="py-7 space-y-3 animate-pulse">
              <div className="h-5 w-52 bg-surface-2 rounded" />
              <div className="h-4 w-96 max-w-full bg-surface-2 rounded" />
              <div className="h-1.5 w-full max-w-md bg-surface-2 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && sheets.length === 0 && (
        <div className="py-16 text-center space-y-2 border-b border-line">
          <BookOpen className="w-6 h-6 text-muted mx-auto" />
          <p className="text-base font-medium text-text">No active sheets yet</p>
          <p className="text-sm text-text-secondary">
            Sheets added to the database will automatically appear here.
          </p>
        </div>
      )}

      {/* Database-Driven Active Sheets */}
      {!loading && !error && sheets.length > 0 && (
        <section className="divide-y divide-line border-b border-line">
          {sheets.map((sheet) => {
            const pct = sheet.progress?.completionPercentage ?? 0;
            const solved = sheet.progress?.solved ?? 0;
            const total = sheet.totalQuestions ?? 0;

            return (
              <article key={sheet.id || sheet.slug} className="py-6 sm:py-7 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                      <span className="font-medium text-accent">{sheet.category}</span>
                      {sheet.totalPatterns > 0 && (
                        <>
                          <span className="text-muted">·</span>
                          <span>{sheet.totalPatterns} Patterns</span>
                        </>
                      )}
                      <span className="text-muted">·</span>
                      <span>{total} Problems</span>
                    </div>

                    <h2 className="text-[19px] font-semibold text-text tracking-tight">
                      <Link to={sheet.route} className="hover:text-accent transition-colors">
                        {sheet.name}
                      </Link>
                    </h2>

                    {sheet.description && (
                      <p className="text-sm text-text-secondary leading-relaxed">
                        {sheet.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-left sm:text-right tabular-nums">
                      <p className="text-xl font-semibold text-text leading-none">
                        {pct}%
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        {solved} / {total} solved
                      </p>
                    </div>

                    <Link to={sheet.route} className="btn-primary !h-9 text-xs shrink-0">
                      <span>{solved > 0 ? 'Continue' : 'Open Sheet'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Categories List */}
                {(sheet.categories || []).length > 0 && (
                  <p className="text-xs text-muted leading-relaxed">
                    {sheet.categories.slice(0, 10).join(' · ')}
                    {sheet.categories.length > 10 ? ` · +${sheet.categories.length - 10} more` : ''}
                  </p>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Subtle Extensible Roadmap Note (no fake stats or dead buttons) */}
      <section className="pt-2 space-y-2.5">
        <h3 className="text-xs font-medium uppercase tracking-[0.06em] text-muted">
          Future Sheets Supported
        </h3>
        <p className="text-xs text-text-secondary leading-relaxed">
          {PLANNED_SHEETS.join(' · ')}
        </p>
      </section>
    </div>
  );
};

export default SheetsPage;
