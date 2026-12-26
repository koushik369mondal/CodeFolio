import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  fetchPatternBySlug,
  savePatternNotes,
  updatePatternProblemProgress,
} from '../api/patterns';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorHandler';
import SelectDropdown from '../components/ui/SelectDropdown';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Play,
  Save,
  AlertCircle,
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

const PatternDetailPage = () => {
  const { slug } = useParams();
  const toast = useToast();

  const [pattern, setPattern] = useState(null);
  const [navigation, setNavigation] = useState({ prev: null, next: null });
  const [notesForm, setNotesForm] = useState({
    explanation: '',
    whenToUse: '',
    coreIntuition: '',
    commonApproaches: '',
    personalNotes: '',
  });
  const [lastSaved, setLastSaved] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingNotes, setSavingNotes] = useState(false);
  const [savingProblemId, setSavingProblemId] = useState(null);
  const [problemNoteDrafts, setProblemNoteDrafts] = useState({});
  const [error, setError] = useState('');

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchPatternBySlug(slug);
      if (res?.success) {
        const { pattern: pat, userNotes, navigation: nav } = res.data;
        setPattern(pat);
        setNavigation(nav || { prev: null, next: null });
        setNotesForm({
          explanation: userNotes?.explanation || '',
          whenToUse: userNotes?.whenToUse || '',
          coreIntuition: userNotes?.coreIntuition || '',
          commonApproaches: userNotes?.commonApproaches || '',
          personalNotes: userNotes?.personalNotes || '',
        });
        setLastSaved(userNotes?.updatedAt || null);
        const drafts = {};
        (pat?.problems || []).forEach((p) => {
          drafts[p.id] = p.progress?.notes || '';
        });
        setProblemNoteDrafts(drafts);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load pattern details.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleSavePatternNotes = async (e) => {
    e.preventDefault();
    setSavingNotes(true);
    try {
      const res = await savePatternNotes(slug, notesForm);
      if (res?.success) {
        setLastSaved(res.data?.updatedAt || new Date().toISOString());
        toast.success('Notes saved');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save pattern notes.'));
    } finally {
      setSavingNotes(false);
    }
  };

  const handleStatusChange = async (problemId, status) => {
    setSavingProblemId(problemId);
    try {
      const res = await updatePatternProblemProgress(problemId, { status });
      if (res?.success) {
        const { progress, patternStats } = res.data;
        setPattern((prev) =>
          prev
            ? {
                ...prev,
                stats: patternStats || prev.stats,
                problems: prev.problems.map((p) => (p.id === problemId ? { ...p, progress } : p)),
              }
            : prev
        );
        window.dispatchEvent(new CustomEvent('pattern-progress-updated'));
        toast.success('Status updated');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setSavingProblemId(null);
    }
  };

  const handleSaveProblemNote = async (problemId) => {
    setSavingProblemId(problemId);
    try {
      const res = await updatePatternProblemProgress(problemId, {
        notes: problemNoteDrafts[problemId] || '',
      });
      if (res?.success) {
        const { progress } = res.data;
        setPattern((prev) =>
          prev
            ? {
                ...prev,
                problems: prev.problems.map((p) => (p.id === problemId ? { ...p, progress } : p)),
              }
            : prev
        );
        toast.success('Problem note saved');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save note.'));
    } finally {
      setSavingProblemId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-7 w-40 bg-surface-2 rounded" />
        <div className="h-10 w-80 bg-surface-2 rounded" />
        <div className="h-44 bg-surface-2 rounded-lg" />
      </div>
    );
  }

  if (error || !pattern) {
    return (
      <div className="py-16 text-center space-y-3">
        <AlertCircle className="w-6 h-6 text-danger mx-auto" />
        <h2 className="text-base font-semibold text-text">Pattern not found</h2>
        <p className="text-sm text-text-secondary">{error || 'The requested pattern does not exist.'}</p>
        <Link to="/patterns" className="btn-secondary text-xs inline-flex items-center gap-1.5">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Pattern Sheet</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-9 animate-fade-up">
      {/* Header */}
      <header className="space-y-4">
        <Link
          to="/patterns"
          className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Pattern Sheet</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-text-secondary font-mono">
              Pattern {String(pattern.patternNumber).padStart(2, '0')} · {pattern.category} · Day {pattern.scheduledDay}
            </p>
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
              {pattern.name}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right tabular-nums">
              <p className="text-xl font-semibold text-accent leading-none">
                {pattern.stats.completionPercentage}%
              </p>
              <p className="text-xs text-text-secondary mt-1">
                {pattern.stats.solvedCount} of {pattern.stats.totalProblems} solved
              </p>
            </div>
          </div>
        </div>

        <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300"
            style={{ width: `${pattern.stats.completionPercentage}%` }}
          />
        </div>
      </header>

      {/* Associated Problems */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-text">Problems</h2>

        <div className="border-t border-b border-line divide-y divide-line">
          {pattern.problems.map((prob) => {
            const isDirect = prob.youtubeLinkType === 'direct';
            return (
              <div key={prob.id} className="py-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                    <span className="text-xs font-mono text-muted tabular-nums">LC {prob.leetcodeNumber}</span>
                    <a
                      href={prob.leetcodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[16px] font-medium text-text hover:text-accent transition-colors"
                    >
                      {prob.title}
                    </a>
                    <span className={`text-xs font-medium capitalize ${DIFF_TEXT[prob.difficulty] || 'text-text-secondary'}`}>
                      {prob.difficulty}
                    </span>
                    {prob.progress.revisionCount > 0 && (
                      <span className="text-xs text-muted">
                        · Revised {prob.progress.revisionCount}×
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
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
                      <span>{isDirect ? 'Video' : 'Search'}</span>
                    </a>
                    <SelectDropdown
                      size="xs"
                      variant="status"
                      align="right"
                      value={prob.progress.status}
                      disabled={savingProblemId === prob.id}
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

                {prob.progress.completedAt && (
                  <p className="text-xs text-muted">
                    First solved {new Date(prob.progress.completedAt).toLocaleDateString()}
                  </p>
                )}

                {/* Per-Problem Notes */}
                <div className="space-y-2 max-w-3xl">
                  <textarea
                    value={problemNoteDrafts[prob.id] ?? ''}
                    onChange={(e) => setProblemNoteDrafts((prev) => ({ ...prev, [prob.id]: e.target.value }))}
                    rows={2}
                    placeholder="Add your notes, approach, or edge cases…"
                    className="input-base text-[13px] resize-y"
                  />
                  <button
                    type="button"
                    disabled={savingProblemId === prob.id}
                    onClick={() => handleSaveProblemNote(prob.id)}
                    className="text-xs font-medium text-accent hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Save problem note
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personal Pattern Notes */}
      <section>
        <form onSubmit={handleSavePatternNotes} className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-line">
            <div>
              <h2 className="text-lg font-semibold text-text">Your Notes</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Build your own private reference for {pattern.name}.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {lastSaved && (
                <span className="text-xs text-muted">Saved {new Date(lastSaved).toLocaleDateString()}</span>
              )}
              <button type="submit" disabled={savingNotes} className="btn-primary !h-8 !min-h-0 text-xs">
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? 'Saving…' : 'Save Notes'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary block">Pattern Explanation</label>
              <textarea
                value={notesForm.explanation}
                onChange={(e) => setNotesForm((p) => ({ ...p, explanation: e.target.value }))}
                rows={4}
                placeholder="How does this pattern work?"
                className="input-base text-sm resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary block">When to Use</label>
              <textarea
                value={notesForm.whenToUse}
                onChange={(e) => setNotesForm((p) => ({ ...p, whenToUse: e.target.value }))}
                rows={4}
                placeholder="Signals and constraints that point to this pattern…"
                className="input-base text-sm resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary block">Core Intuition</label>
              <textarea
                value={notesForm.coreIntuition}
                onChange={(e) => setNotesForm((p) => ({ ...p, coreIntuition: e.target.value }))}
                rows={4}
                placeholder="Key invariant or mental model…"
                className="input-base text-sm resize-y"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-text-secondary block">Common Approaches</label>
              <textarea
                value={notesForm.commonApproaches}
                onChange={(e) => setNotesForm((p) => ({ ...p, commonApproaches: e.target.value }))}
                rows={4}
                placeholder="Pseudocode or template…"
                className="input-base text-[13px] font-mono resize-y"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-text-secondary block">Personal Notes & Revisions</label>
            <textarea
              value={notesForm.personalNotes}
              onChange={(e) => setNotesForm((p) => ({ ...p, personalNotes: e.target.value }))}
              rows={3}
              placeholder="Mistakes to avoid next time…"
              className="input-base text-sm resize-y"
            />
          </div>
        </form>
      </section>

      {/* Prev / Next Navigation */}
      <nav className="flex items-center justify-between gap-4 pt-6 border-t border-line text-sm">
        {navigation.prev ? (
          <Link
            to={`/patterns/${navigation.prev.slug}`}
            className="inline-flex items-center gap-2 text-text-secondary hover:text-accent transition-colors min-w-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span className="truncate">{String(navigation.prev.patternNumber).padStart(2, '0')} · {navigation.prev.name}</span>
          </Link>
        ) : (
          <span />
        )}
        {navigation.next && (
          <Link
            to={`/patterns/${navigation.next.slug}`}
            className="inline-flex items-center gap-2 text-text-secondary hover:text-accent transition-colors min-w-0 text-right"
          >
            <span className="truncate">{String(navigation.next.patternNumber).padStart(2, '0')} · {navigation.next.name}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        )}
      </nav>
    </div>
  );
};

export default PatternDetailPage;
