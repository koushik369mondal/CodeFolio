import React, { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchPatterns,
  updatePatternProblemProgress,
} from '../api/patterns';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorHandler';
import {
  Search,
  X,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Play,
  StickyNote,
  CalendarDays,
  AlertCircle,
  Save,
  Check,
  ChevronsDownUp,
  ChevronsUpDown,
} from 'lucide-react';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', cls: 'text-text-secondary' },
  { value: 'attempted', label: 'Attempted', cls: 'text-medium' },
  { value: 'solved', label: 'Solved', cls: 'text-easy' },
  { value: 'needs_revision', label: 'Needs Revision', cls: 'text-danger' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'not_started', label: 'Not Started' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'needs_revision', label: 'Needs Revision' },
];

const CATEGORY_FILTERS = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Binary Search',
  'Stack',
  'Queue',
  'Heap',
  'Greedy',
  'Trees',
  'Graphs',
  'Backtracking',
  'Dynamic Programming',
  'Trie',
  'Bit Manipulation',
  'Math',
  'Other',
];

const DIFF_TEXT = {
  easy: 'text-easy',
  medium: 'text-medium',
  hard: 'text-hard',
};

const getStatusCls = (val) => (STATUS_OPTIONS.find((s) => s.value === val) || STATUS_OPTIONS[0]).cls;

/* ── Minimal Notes Modal ─────────────────────────────────────────────── */
const NotesModal = ({ problem, onClose, onSave, saving }) => {
  const [notes, setNotes] = useState(problem?.progress?.notes || '');

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!problem) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-card border border-line p-6 space-y-4 shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted tabular-nums">LC {problem.leetcodeNumber}</p>
            <h3 className="text-base font-semibold text-text mt-0.5">{problem.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-text hover:bg-surface-2 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={7}
          placeholder="Key intuition, edge cases, complexity, or mistakes to avoid..."
          className="input-base resize-y text-sm leading-relaxed"
          autoFocus
        />

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost text-xs">
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onSave(problem.id, notes)}
            className="btn-primary text-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save Notes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── Main Pattern Sheet Page ─────────────────────────────────────────── */
const PatternsPage = () => {
  const toast = useToast();
  const searchRef = useRef(null);

  const [patterns, setPatterns] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [sortBy, setSortBy] = useState('number');

  const [expanded, setExpanded] = useState(() => new Set([1, 2]));
  const [updatingId, setUpdatingId] = useState(null);
  const [noteModalProblem, setNoteModalProblem] = useState(null);
  const [savingNote, setSavingNote] = useState(false);

  const loadData = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError('');
      const res = await fetchPatterns({});
      if (res?.success) {
        setPatterns(res.data.patterns || []);
        setOverview(res.data.overview || null);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load DSA Pattern Sheet.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Pattern Sheet · CodeFolio';
    loadData();
  }, [loadData]);

  useEffect(() => {
    const onKey = (e) => {
      const inInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (e.key === '/' && !inInput && !noteModalProblem) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [noteModalProblem]);

  const filteredPatterns = useMemo(() => {
    let list = [...patterns];

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((pat) => {
        if (pat.name.toLowerCase().includes(q)) return true;
        if (pat.category.toLowerCase().includes(q)) return true;
        if (String(pat.patternNumber).padStart(2, '0').includes(q)) return true;
        return pat.problems.some(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            String(p.leetcodeNumber).includes(q) ||
            `lc ${p.leetcodeNumber}`.includes(q) ||
            `lc${p.leetcodeNumber}`.includes(q)
        );
      });
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'needs_revision') {
        list = list.filter((pat) => pat.problems.some((p) => p.progress.status === 'needs_revision'));
      } else {
        list = list.filter((pat) => pat.stats.status === statusFilter);
      }
    }

    if (categoryFilter !== 'all') {
      const cat = categoryFilter.toLowerCase();
      list = list.filter(
        (pat) =>
          pat.category.toLowerCase() === cat ||
          (pat.filterCategories || []).some((c) => c.toLowerCase() === cat)
      );
    }

    if (difficultyFilter !== 'all') {
      list = list.filter((pat) => pat.problems.some((p) => p.difficulty === difficultyFilter));
    }

    if (sortBy === 'completion_desc') {
      list.sort((a, b) => b.stats.completionPercentage - a.stats.completionPercentage || a.patternNumber - b.patternNumber);
    } else if (sortBy === 'completion_asc') {
      list.sort((a, b) => a.stats.completionPercentage - b.stats.completionPercentage || a.patternNumber - b.patternNumber);
    } else if (sortBy === 'day') {
      list.sort((a, b) => a.scheduledDay - b.scheduledDay || a.patternNumber - b.patternNumber);
    } else {
      list.sort((a, b) => a.patternNumber - b.patternNumber);
    }

    return list;
  }, [patterns, search, statusFilter, categoryFilter, difficultyFilter, sortBy]);

  const toggleExpand = (num) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const allExpanded = filteredPatterns.length > 0 && filteredPatterns.every((p) => expanded.has(p.patternNumber));
  const toggleExpandAll = () => {
    setExpanded(allExpanded ? new Set() : new Set(filteredPatterns.map((p) => p.patternNumber)));
  };

  const handleStatusChange = async (patternId, problemId, nextStatus) => {
    setUpdatingId(problemId);
    try {
      const res = await updatePatternProblemProgress(problemId, { status: nextStatus });
      if (res?.success) {
        const { progress, patternStats, overview: newOverview } = res.data;
        setPatterns((prev) =>
          prev.map((pat) =>
            pat.id !== patternId
              ? pat
              : {
                  ...pat,
                  stats: patternStats || pat.stats,
                  problems: pat.problems.map((p) => (p.id === problemId ? { ...p, progress } : p)),
                }
          )
        );
        if (newOverview) setOverview(newOverview);
        window.dispatchEvent(new CustomEvent('pattern-progress-updated'));
        toast.success(`Updated to ${(STATUS_OPTIONS.find((s) => s.value === nextStatus) || STATUS_OPTIONS[0]).label}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveNotes = async (problemId, notes) => {
    setSavingNote(true);
    try {
      const res = await updatePatternProblemProgress(problemId, { notes });
      if (res?.success) {
        const { progress } = res.data;
        setPatterns((prev) =>
          prev.map((pat) => ({
            ...pat,
            problems: pat.problems.map((p) => (p.id === problemId ? { ...p, progress } : p)),
          }))
        );
        toast.success('Notes saved');
        setNoteModalProblem(null);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save notes.'));
    } finally {
      setSavingNote(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setDifficultyFilter('all');
    setSortBy('number');
  };

  const hasFilters = search.trim() || statusFilter !== 'all' || categoryFilter !== 'all' || difficultyFilter !== 'all';
  const totalPatterns = overview?.totalPatterns ?? 56;
  const totalProblems = overview?.totalProblems ?? 112;
  const solvedCount = overview?.problemsSolved ?? 0;
  const remainingCount = Math.max(0, totalProblems - solvedCount);
  const completionPct = overview?.completionPercentage ?? 0;

  return (
    <div className="space-y-8 animate-fade-up">
      {/* A. Compact Page Heading */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link to="/sheets" className="text-xs text-text-secondary hover:text-accent transition-colors inline-flex items-center gap-1 mb-1.5">
            <span>← All Sheets</span>
          </Link>
          <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
            DSA Pattern Sheet
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Master 56 essential DSA patterns through structured practice.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/tracker" className="btn-outline !h-9 text-xs">
            <CalendarDays className="w-3.5 h-3.5 text-accent" />
            <span>45-Day Tracker</span>
          </Link>
          <button type="button" onClick={toggleExpandAll} className="btn-ghost !h-9 text-xs">
            {allExpanded ? <ChevronsDownUp className="w-3.5 h-3.5" /> : <ChevronsUpDown className="w-3.5 h-3.5" />}
            <span>{allExpanded ? 'Collapse All' : 'Expand All'}</span>
          </button>
        </div>
      </header>

      {/* B. Lightweight Typographic Progress Overview */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-text-secondary tabular-nums">
            <span><strong className="font-semibold text-text">{totalPatterns}</strong> Patterns</span>
            <span className="text-muted">·</span>
            <span><strong className="font-semibold text-text">{totalProblems}</strong> Problems</span>
            <span className="text-muted">·</span>
            <span><strong className="font-semibold text-accent">{loading ? '—' : solvedCount}</strong> Solved</span>
            <span className="text-muted">·</span>
            <span><strong className="font-medium text-text">{loading ? '—' : remainingCount}</strong> Remaining</span>
          </div>
          <span className="text-sm font-semibold text-accent tabular-nums">
            {loading ? '—' : `${completionPct}%`} Complete
          </span>
        </div>

        <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-500 ease-out"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </section>

      {/* C. Single Clean Search & Filter Toolbar */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patterns or problems…"
              className="input-base h-9 pl-9 pr-8 text-[13px]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-text cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Category"
              className="h-9 px-3 text-[13px] rounded-lg bg-surface-2 border border-line text-text focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="all">Category: All</option>
              {CATEGORY_FILTERS.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              aria-label="Difficulty"
              className="h-9 px-3 text-[13px] rounded-lg bg-surface-2 border border-line text-text focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="all">Difficulty: All</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort"
              className="h-9 px-3 text-[13px] rounded-lg bg-surface-2 border border-line text-text focus:outline-none focus:border-accent cursor-pointer"
            >
              <option value="number">Sort: Pattern #</option>
              <option value="day">Sort: Day</option>
              <option value="completion_desc">Completion: High–Low</option>
              <option value="completion_asc">Completion: Low–High</option>
            </select>
          </div>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((sf) => {
              const active = statusFilter === sf.value;
              return (
                <button
                  key={sf.value}
                  type="button"
                  onClick={() => setStatusFilter(sf.value)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-accent text-white'
                      : 'text-text-secondary hover:text-text hover:bg-surface-2'
                  }`}
                >
                  {sf.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-muted tabular-nums">
            <span>{filteredPatterns.length} of {patterns.length}</span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-accent hover:underline font-medium cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Error */}
      {error && !loading && (
        <div className="py-10 text-center space-y-2 border-t border-line">
          <AlertCircle className="w-5 h-5 text-danger mx-auto" />
          <p className="text-sm text-danger">{error}</p>
          <button type="button" onClick={() => loadData()} className="btn-secondary text-xs mt-1">
            Retry
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="border-t border-line divide-y divide-line">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="py-5 flex items-center justify-between animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-56 bg-surface-2 rounded" />
                <div className="h-3 w-28 bg-surface-2 rounded" />
              </div>
              <div className="h-4 w-12 bg-surface-2 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && filteredPatterns.length === 0 && (
        <div className="py-14 text-center border-t border-line space-y-2">
          <p className="text-sm font-medium text-text">No patterns match your filters</p>
          <p className="text-xs text-text-secondary">Try clearing your search or selecting another category.</p>
          <button type="button" onClick={clearFilters} className="btn-secondary text-xs mt-2">
            Clear Filters
          </button>
        </div>
      )}

      {/* D. Clean Expandable Pattern List (Hairline-separated, zero heavy cards) */}
      {!loading && !error && filteredPatterns.length > 0 && (
        <div className="border-t border-b border-line divide-y divide-line">
          {filteredPatterns.map((pat) => {
            const isOpen = expanded.has(pat.patternNumber);
            const isDone = pat.stats.solvedCount === pat.stats.totalProblems && pat.stats.totalProblems > 0;
            const hasRevision = pat.problems.some((p) => p.progress.status === 'needs_revision');

            return (
              <div key={pat.id}>
                {/* Pattern Row */}
                <div className="flex items-center gap-3 py-4 hover:bg-surface-2/60 transition-colors px-2 -mx-2 rounded-lg">
                  <button
                    type="button"
                    onClick={() => toggleExpand(pat.patternNumber)}
                    className="flex items-start sm:items-center gap-4 flex-1 min-w-0 text-left cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span className="text-xs font-mono text-muted w-6 shrink-0 pt-0.5 sm:pt-0 tabular-nums">
                      {String(pat.patternNumber).padStart(2, '0')}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h2 className="text-[15px] font-medium text-text leading-snug truncate">
                        {pat.name}
                      </h2>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {pat.category} · Day {pat.scheduledDay}
                        {hasRevision && (
                          <span className="text-danger ml-2">· Needs revision</span>
                        )}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-4 shrink-0">
                    <Link
                      to={`/patterns/${pat.slug}`}
                      className="hidden sm:inline text-xs text-text-secondary hover:text-accent transition-colors"
                    >
                      Details
                    </Link>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums min-w-[42px] justify-end ${
                        isDone ? 'text-accent' : 'text-text-secondary'
                      }`}
                    >
                      {isDone && <Check className="w-3.5 h-3.5" />}
                      <span>
                        {pat.stats.solvedCount}/{pat.stats.totalProblems}
                      </span>
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleExpand(pat.patternNumber)}
                      className="p-1 text-muted hover:text-text transition-colors cursor-pointer"
                      aria-label={isOpen ? 'Collapse pattern' : 'Expand pattern'}
                    >
                      {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Expanded Problems Table-like List */}
                {isOpen && (
                  <div className="pl-6 sm:pl-10 pr-2 pb-3 divide-y divide-line border-t border-line/70 bg-surface-2/40 rounded-b-lg">
                    {pat.problems.map((prob) => {
                      const isDirectVideo = prob.youtubeLinkType === 'direct';
                      const hasNotes = Boolean(prob.progress.notes?.trim());

                      return (
                        <div
                          key={prob.id}
                          className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 py-3 text-[13.5px]"
                        >
                          {/* LC #, Title, Difficulty */}
                          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 min-w-0 flex-1">
                            <span className="text-xs font-mono text-muted w-12 shrink-0 tabular-nums">
                              LC {prob.leetcodeNumber}
                            </span>
                            <a
                              href={prob.leetcodeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-text hover:text-accent transition-colors truncate"
                            >
                              {prob.title}
                            </a>
                            <span className={`text-xs font-medium capitalize shrink-0 ${DIFF_TEXT[prob.difficulty] || 'text-text-secondary'}`}>
                              {prob.difficulty}
                            </span>
                          </div>

                          {/* Minimal Inline Actions */}
                          <div className="flex flex-wrap items-center gap-3 pl-0 md:pl-4 shrink-0">
                            <a
                              href={prob.leetcodeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text transition-colors"
                              title="Open on LeetCode"
                            >
                              <span>LeetCode</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>

                            <a
                              href={prob.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-text transition-colors"
                              title={prob.youtubeLabel || 'Watch YouTube solution'}
                            >
                              <Play className="w-3 h-3 text-[#E05A5A] fill-[#E05A5A]" />
                              <span>{isDirectVideo ? 'Video' : 'Search'}</span>
                            </a>

                            <button
                              type="button"
                              onClick={() => setNoteModalProblem(prob)}
                              className={`inline-flex items-center gap-1 text-xs transition-colors cursor-pointer ${
                                hasNotes ? 'text-accent font-medium' : 'text-text-secondary hover:text-text'
                              }`}
                              title={hasNotes ? 'Edit notes' : 'Add notes'}
                            >
                              <StickyNote className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Notes</span>
                            </button>

                            <select
                              value={prob.progress.status}
                              disabled={updatingId === prob.id}
                              onChange={(e) => handleStatusChange(pat.id, prob.id, e.target.value)}
                              aria-label={`Status for ${prob.title}`}
                              className={`h-7 pl-2 pr-6 rounded-md text-xs font-medium bg-background border border-line focus:outline-none focus:border-accent cursor-pointer ${getStatusCls(
                                prob.progress.status
                              )}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value} className="text-text bg-card">
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })}

                    <div className="sm:hidden pt-2">
                      <Link
                        to={`/patterns/${pat.slug}`}
                        className="text-xs text-accent font-medium hover:underline"
                      >
                        View pattern notes & details →
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {noteModalProblem && (
        <NotesModal
          problem={noteModalProblem}
          onClose={() => setNoteModalProblem(null)}
          onSave={handleSaveNotes}
          saving={savingNote}
        />
      )}
    </div>
  );
};

export default PatternsPage;
