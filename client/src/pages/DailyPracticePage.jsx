import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchDailyPractice, updatePatternProblemProgress } from '../api/patterns';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorHandler';
import SubNavTabs, { SHEETS_TABS } from '../components/layout/SubNavTabs';
import SelectDropdown from '../components/ui/SelectDropdown';
import {
  Eye,
  EyeOff,
  ExternalLink,
  Play,
  CalendarDays,
  AlertCircle,
  Check,
} from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', cls: 'text-text-secondary', dotClass: 'bg-muted' },
  { value: 'attempted', label: 'Attempted', cls: 'text-medium', dotClass: 'bg-medium' },
  { value: 'solved', label: 'Solved', cls: 'text-easy', dotClass: 'bg-easy' },
  { value: 'needs_revision', label: 'Needs Revision', cls: 'text-danger', dotClass: 'bg-danger' },
];

const DIFF_TEXT = {
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
};

const getStatusCls = (val) => (STATUS_OPTIONS.find((s) => s.value === val) || STATUS_OPTIONS[0]).cls;

const DailyPracticePage = () => {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blindMode, setBlindMode] = useState(true);
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [updatingId, setUpdatingId] = useState(null);

  const loadPractice = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      setError('');
      const res = await fetchDailyPractice();
      if (res?.success) setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load daily practice session.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Daily Practice · CodeFolio';
    loadPractice();
  }, [loadPractice]);

  const handleStatusChange = async (problemId, status) => {
    setUpdatingId(problemId);
    try {
      const res = await updatePatternProblemProgress(problemId, { status });
      if (res?.success) {
        window.dispatchEvent(new CustomEvent('pattern-progress-updated'));
        await loadPractice(false);
        toast.success('Progress saved');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const toggleReveal = (id) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-56 bg-surface-2 rounded" />
        <div className="h-44 bg-surface-2 rounded-xl" />
        <div className="h-44 bg-surface-2 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-14 text-center space-y-2">
        <AlertCircle className="w-5 h-5 text-danger mx-auto" />
        <p className="text-sm text-danger">{error}</p>
        <button type="button" onClick={() => loadPractice()} className="btn-secondary text-xs">Retry</button>
      </div>
    );
  }

  const scheduledPatterns = data?.scheduledPatterns || [];
  const mixedPicks = data?.mixedPicks || [];
  const revisionProblems = data?.revisionProblems || [];
  const goldenRules = data?.goldenRules || [];

  return (
    <div className="space-y-10 animate-fade-up">
      {/* Header */}
      <div className="space-y-4">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
              Daily Practice
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              {data?.isBufferPhase
                ? 'Buffer phase: focus on pending problems, revisions, and weak patterns.'
                : `Day ${data?.activeDay ?? 1} of 28 · ${data?.overview?.solvedTodayCount ?? 0} solved today.`}
            </p>
          </div>
        </header>

        <SubNavTabs items={SHEETS_TABS} />
      </div>

      {/* Today's Scheduled Patterns */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-text">
            {data?.isBufferPhase ? 'Scheduled Curriculum Complete' : `Today's Patterns · Day ${data?.activeDay}`}
          </h2>
          <Link to="/patterns" className="text-xs font-medium text-accent hover:underline">
            Open full sheet
          </Link>
        </div>

        {scheduledPatterns.length === 0 ? (
          <p className="py-8 text-sm text-text-secondary border-y border-line">
            All 28 scheduled pattern days are done. Practice with the mixed set below.
          </p>
        ) : (
          <div className="border-t border-b border-line divide-y divide-line">
            {scheduledPatterns.map((pat) => (
              <div key={pat.id} className="py-5 space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    to={`/patterns/${pat.slug}`}
                    className="text-[15px] font-semibold text-text hover:text-accent transition-colors"
                  >
                    {String(pat.patternNumber).padStart(2, '0')} · {pat.name}
                  </Link>
                  <span className="text-xs text-text-secondary tabular-nums">
                    {pat.stats.solvedCount}/{pat.stats.totalProblems} solved
                  </span>
                </div>

                <div className="divide-y divide-line/60 pl-4 sm:pl-6">
                  {pat.problems.map((prob) => (
                    <div key={prob.id} className="flex flex-col md:flex-row md:items-center justify-between gap-2 py-2.5 text-sm">
                      <div className="flex flex-wrap items-baseline gap-x-3 min-w-0">
                        <span className="text-xs font-mono text-muted tabular-nums w-12 shrink-0">LC {prob.leetcodeNumber}</span>
                        <a
                          href={prob.leetcodeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-text hover:text-accent truncate"
                        >
                          {prob.title}
                        </a>
                        <span className={`text-xs font-medium capitalize ${DIFF_TEXT[prob.difficulty]}`}>
                          {prob.difficulty}
                        </span>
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
                        <a
                          href={prob.youtubeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text"
                          title={prob.youtubeLabel}
                        >
                          <Play className="w-3 h-3 text-[#E05A5A] fill-[#E05A5A]" />
                          <span>{prob.youtubeLinkType === 'direct' ? 'Video' : 'Search'}</span>
                        </a>
                        <SelectDropdown
                          size="xs"
                          variant="status"
                          align="right"
                          value={prob.progress.status}
                          disabled={updatingId === prob.id}
                          onChange={(val) => handleStatusChange(prob.id, val)}
                          ariaLabel={`Status for ${prob.title}`}
                          options={STATUS_OPTIONS.map((opt) => ({
                            value: opt.value,
                            label: opt.label,
                            dotClass: opt.dotClass,
                            colorClass: opt.cls,
                          }))}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Mixed Blind Practice */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-text">Mixed Practice</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Four problems from distinct patterns. Identify the pattern before revealing.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBlindMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer self-start sm:self-auto ${
              blindMode ? 'bg-accent/10 text-accent' : 'bg-surface-2 text-text-secondary'
            }`}
          >
            {blindMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{blindMode ? 'Blind mode on' : 'Blind mode off'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {mixedPicks.map((prob) => {
            const isHidden = blindMode && !revealedIds.has(prob.id);
            return (
              <div key={prob.id} className="p-5 rounded-xl bg-surface-2 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-muted tabular-nums">
                      LC {prob.leetcodeNumber} · <span className={`capitalize font-medium ${DIFF_TEXT[prob.difficulty]}`}>{prob.difficulty}</span>
                    </p>
                    <h3 className="text-[15px] font-medium text-text mt-1 truncate">{prob.title}</h3>
                  </div>

                  <SelectDropdown
                    size="xs"
                    variant="status"
                    align="right"
                    value={prob.progress.status}
                    disabled={updatingId === prob.id}
                    onChange={(val) => handleStatusChange(prob.id, val)}
                    ariaLabel={`Status for ${prob.title}`}
                    options={STATUS_OPTIONS.map((opt) => ({
                      value: opt.value,
                      label: opt.label,
                      dotClass: opt.dotClass,
                      colorClass: opt.cls,
                    }))}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                  {isHidden ? (
                    <button
                      type="button"
                      onClick={() => toggleReveal(prob.id)}
                      className="text-xs font-medium text-accent hover:underline cursor-pointer"
                    >
                      Reveal pattern
                    </button>
                  ) : (
                    <Link to={`/patterns/${prob.patternSlug}`} className="text-xs text-text-secondary hover:text-accent truncate">
                      {String(prob.patternNumber).padStart(2, '0')} · {prob.patternName}
                    </Link>
                  )}

                  <div className="flex items-center gap-3 shrink-0">
                    <a
                      href={prob.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-text-secondary hover:text-text inline-flex items-center gap-1"
                    >
                      <span>LC</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={prob.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-text-secondary hover:text-text inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 text-[#E05A5A] fill-[#E05A5A]" />
                      <span>{prob.youtubeLinkType === 'direct' ? 'Video' : 'Search'}</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pending Revisions */}
      {revisionProblems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold text-text">Pending Revisions</h2>
            <Link to="/review" className="text-xs font-medium text-accent hover:underline">Review queue</Link>
          </div>
          <div className="border-t border-b border-line divide-y divide-line">
            {revisionProblems.map((prob) => (
              <div key={prob.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div className="flex items-baseline gap-3 min-w-0">
                  <span className="text-xs font-mono text-muted shrink-0">LC {prob.leetcodeNumber}</span>
                  <Link to={`/patterns/${prob.patternSlug}`} className="font-medium text-text hover:text-accent truncate">
                    {prob.title}
                  </Link>
                  <span className="hidden sm:inline text-xs text-muted truncate">{prob.patternName}</span>
                </div>
                <button
                  type="button"
                  disabled={updatingId === prob.id}
                  onClick={() => handleStatusChange(prob.id, 'solved')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Mark Solved</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Golden Rules */}
      <section className="pt-4 border-t border-line space-y-4">
        <h2 className="text-lg font-semibold text-text">Golden Rules</h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {goldenRules.map((rule) => (
            <li key={rule.number} className="space-y-1">
              <span className="text-xs font-medium text-accent tabular-nums">0{rule.number}</span>
              <p className="text-sm font-medium text-text leading-snug">{rule.title}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};

export default DailyPracticePage;
