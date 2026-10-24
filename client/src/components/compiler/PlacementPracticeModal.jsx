import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Briefcase,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  Circle,
  ExternalLink,
  BookOpen,
  Video,
  UploadCloud,
  RefreshCw,
  X,
  ChevronDown,
  ChevronRight,
  Code2,
  Flame,
  Award,
  Bookmark,
  FileSpreadsheet,
} from 'lucide-react';
import {
  fetchPlacementProblems,
  importPlacementCSV,
  updatePlacementProblemStatus,
} from '../../api/compiler';
import { useToast } from '../../context/ToastContext';

const DEFAULT_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1nMz5S_8qkF6Ww6Bnc9jp-BY7P0-lkP-qU22cBgE6sUE/edit?gid=1831291724#gid=1831291724';

const STATUS_OPTIONS = [
  { id: 'all', label: 'All Status' },
  { id: 'Solved', label: 'Solved', icon: CheckCircle2, color: 'text-easy' },
  { id: 'In Progress', label: 'In Progress', icon: Clock, color: 'text-medium' },
  { id: 'Revisit', label: 'Revisit', icon: RotateCcw, color: 'text-amber-400' },
  { id: 'Not Attempted', label: 'Not Attempted', icon: Circle, color: 'text-muted' },
];

const DIFFICULTY_TABS = [
  { id: 'all', label: 'All Levels' },
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

export default function PlacementPracticeModal({ isOpen, onClose, onSelectProblem, activeProblemId }) {
  const { showToast } = useToast();

  const [problems, setProblems] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('');
  const [chapterFilter, setChapterFilter] = useState('');

  // Importer Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sheetUrlInput, setSheetUrlInput] = useState(DEFAULT_SHEET_URL);
  const [csvTextInput, setCsvTextInput] = useState('');
  const [overwriteStatusOption, setOverwriteStatusOption] = useState(false);
  const [activeImportTab, setActiveImportTab] = useState('sheet'); // 'sheet' | 'csv'

  // Load placement problems
  const loadPlacementData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchPlacementProblems();
      if (res?.success && res.data) {
        setProblems(res.data.problems || []);
        setMetrics(res.data.metrics || null);
      }
    } catch (err) {
      console.error('Failed to load placement problems:', err);
      showToast('Could not load placement practice sheet', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (isOpen) {
      loadPlacementData();
    }
  }, [isOpen, loadPlacementData]);

  // Handle problem status change
  const handleStatusChange = async (problemId, newStatus, e) => {
    e.stopPropagation();
    try {
      // Optimistic update
      setProblems((prev) =>
        prev.map((p) => (p.id === problemId || p._id === problemId ? { ...p, status: newStatus } : p))
      );
      await updatePlacementProblemStatus(problemId, { status: newStatus });
      showToast(`Status updated to "${newStatus}"`, 'success');
      loadPlacementData(); // refresh metrics
    } catch (err) {
      console.error('Failed to update status:', err);
      showToast('Failed to update problem status', 'error');
      loadPlacementData();
    }
  };

  // Handle CSV Import / Google Sheet Sync
  const handleImportSubmit = async (e) => {
    e.preventDefault();
    try {
      setImporting(true);
      const payload = {
        overwriteStatus: overwriteStatusOption,
      };

      if (activeImportTab === 'sheet') {
        payload.sheetUrl = sheetUrlInput.trim();
      } else {
        if (!csvTextInput.trim()) {
          showToast('Please paste CSV text or select a CSV file', 'error');
          setImporting(false);
          return;
        }
        payload.csvContent = csvTextInput.trim();
      }

      const res = await importPlacementCSV(payload);
      if (res?.success) {
        showToast(res.message || 'Placement practice sheet successfully imported!', 'success');
        setIsImportModalOpen(false);
        setCsvTextInput('');
        await loadPlacementData();
      }
    } catch (err) {
      console.error('Import failed:', err);
      showToast(err.response?.data?.message || err.message || 'Import failed', 'error');
    } finally {
      setImporting(false);
    }
  };

  // Handle local file upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      setCsvTextInput(event.target.result || '');
      setActiveImportTab('csv');
      showToast(`Loaded ${file.name} (${Math.round(file.size / 1024)} KB)`, 'info');
    };
    reader.readAsText(file);
  };

  // Filtered problems list
  const filteredProblems = useMemo(() => {
    return problems.filter((p) => {
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(query);
        const matchChapter = p.chapter?.toLowerCase().includes(query);
        const matchPattern = p.pattern?.toLowerCase().includes(query);
        const matchCompany = (p.companyTags || []).some((c) => c.toLowerCase().includes(query));
        if (!matchTitle && !matchChapter && !matchPattern && !matchCompany) return false;
      }

      // Difficulty
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) {
        return false;
      }

      // Status
      if (statusFilter !== 'all' && (p.status || 'Not Attempted') !== statusFilter) {
        return false;
      }

      // Company
      if (companyFilter && !(p.companyTags || []).some((c) => c.toLowerCase() === companyFilter.toLowerCase())) {
        return false;
      }

      // Chapter
      if (chapterFilter && p.chapter !== chapterFilter) {
        return false;
      }

      return true;
    });
  }, [problems, searchQuery, difficultyFilter, statusFilter, companyFilter, chapterFilter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-fade-in">
      <div
        data-lenis-prevent="true"
        data-scroll-pane="true"
        className="w-full max-w-6xl h-[92vh] flex flex-col bg-surface border border-card-edge rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
      >
        {/* ── Top Header Ribbon ────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-card-edge bg-surface-2/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-accent/15 border border-accent/30 flex items-center justify-center text-accent shrink-0 shadow-inner">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-foreground tracking-tight">
                  Placement Practice · PRIME 150
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-accent/15 text-accent border border-accent/30">
                  DSA Sheet
                </span>
              </div>
              <p className="text-xs text-muted truncate">
                Curated interview questions mapped across Foundations, Trees, Graphs & Dynamic Programming.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Sync / Import Button */}
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="btn-secondary h-8 px-3 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              title="Import or sync from Google Sheet CSV"
            >
              <UploadCloud className="w-3.5 h-3.5 text-accent" />
              <span className="hidden sm:inline">Import CSV / Sync Sheet</span>
              <span className="sm:hidden">Sync</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-muted hover:text-foreground hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
              title="Close Placement Practice"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* ── Progress Dashboard Strip ─────────────────────────────────────── */}
        {metrics && (
          <div className="px-5 py-3 border-b border-card-edge bg-surface-2/60 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Overall Progress */}
              <div className="flex items-center gap-4 flex-1">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-lg font-extrabold text-foreground tabular-nums">
                      {metrics.solved}
                    </span>
                    <span className="text-xs text-muted">/ {metrics.total} Solved</span>
                    <span className="text-xs font-mono font-bold text-accent">
                      ({metrics.percentSolved}%)
                    </span>
                  </div>
                  <div className="w-48 sm:w-64 h-2 bg-surface-2 rounded-full overflow-hidden mt-1.5 border border-line">
                    <div
                      className="h-full bg-gradient-to-r from-accent to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, metrics.percentSolved)}%` }}
                    />
                  </div>
                </div>

                {/* Difficulty Pills */}
                <div className="hidden md:flex items-center gap-3 pl-4 border-l border-card-edge text-xs font-mono">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-easy" />
                    <span className="text-muted">Easy:</span>
                    <span className="font-semibold text-foreground">
                      {metrics.easy?.solved} / {metrics.easy?.total}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-medium" />
                    <span className="text-muted">Medium:</span>
                    <span className="font-semibold text-foreground">
                      {metrics.medium?.solved} / {metrics.medium?.total}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-hard" />
                    <span className="text-muted">Hard:</span>
                    <span className="font-semibold text-foreground">
                      {metrics.hard?.solved} / {metrics.hard?.total}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Breakdown Pills */}
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className="px-2 py-0.5 rounded-md bg-easy/10 border border-easy/25 text-easy">
                  {metrics.solved} Solved
                </span>
                <span className="px-2 py-0.5 rounded-md bg-medium/10 border border-medium/25 text-medium">
                  {metrics.inProgress} In Progress
                </span>
                <span className="px-2 py-0.5 rounded-md bg-amber-400/10 border border-amber-400/25 text-amber-400">
                  {metrics.revisit} Revisit
                </span>
                <span className="px-2 py-0.5 rounded-md bg-surface-2 border border-card-edge text-muted">
                  {metrics.notAttempted} Unsolved
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ── Filters & Search Toolbar ─────────────────────────────────────── */}
        <div className="p-4 border-b border-card-edge bg-surface space-y-3 shrink-0">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by problem name, company (Google, Amazon), chapter, or pattern..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-2 border border-line rounded-lg text-foreground placeholder:text-muted focus:outline-none focus:border-accent"
              />
            </div>

            {/* Difficulty Tabs */}
            <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-lg border border-card-edge shrink-0">
              {DIFFICULTY_TABS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficultyFilter(d.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    difficultyFilter === d.id
                      ? 'bg-surface text-accent font-bold shadow-xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-lg border border-card-edge shrink-0">
              {STATUS_OPTIONS.slice(0, 4).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                    statusFilter === s.id
                      ? 'bg-surface text-foreground font-bold shadow-xs border border-line'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Top Companies Filter Pills */}
          {metrics?.companies && metrics.companies.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-[11px]">
              <span className="text-muted font-medium text-xs mr-1 shrink-0">Top Targets:</span>
              <button
                type="button"
                onClick={() => setCompanyFilter('')}
                className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors shrink-0 ${
                  companyFilter === ''
                    ? 'bg-accent text-white font-bold'
                    : 'bg-surface-2 text-muted hover:text-foreground'
                }`}
              >
                All Companies
              </button>
              {metrics.companies.slice(0, 10).map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCompanyFilter(companyFilter === c.name ? '' : c.name)}
                  className={`px-2 py-0.5 rounded-md cursor-pointer transition-colors flex items-center gap-1 shrink-0 ${
                    companyFilter === c.name
                      ? 'bg-accent text-white font-bold'
                      : 'bg-surface-2 text-muted hover:text-foreground border border-card-edge'
                  }`}
                >
                  <span>{c.name}</span>
                  <span className="text-[10px] opacity-70">({c.count})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Problem Rows List ────────────────────────────────────────────── */}
        <div
          data-lenis-prevent="true"
          data-scroll-pane="true"
          className="flex-1 min-h-0 overflow-y-auto divide-y divide-card-edge/50 custom-scrollbar bg-background"
        >
          {loading ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs text-muted font-mono">Loading Prime 150 placement questions…</p>
            </div>
          ) : filteredProblems.length === 0 ? (
            <div className="p-16 text-center space-y-3">
              <Briefcase className="w-8 h-8 text-muted/60 mx-auto" />
              <p className="text-sm font-semibold text-foreground">No questions match your filter criteria.</p>
              <p className="text-xs text-muted">Try clearing filters or search queries.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDifficultyFilter('all');
                  setStatusFilter('all');
                  setCompanyFilter('');
                  setChapterFilter('');
                }}
                className="btn-secondary h-8 px-3 text-xs font-medium cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            filteredProblems.map((problem) => {
              const isSelected = (problem.id || problem._id) === activeProblemId;
              const isSolved = problem.status === 'Solved';

              return (
                <div
                  key={problem.id || problem._id}
                  onClick={() => {
                    onSelectProblem(problem.id || problem._id);
                    onClose();
                  }}
                  className={`
                    p-3.5 sm:p-4 hover:bg-surface-2/70 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer group
                    ${isSelected ? 'bg-accent/10 border-l-2 border-accent' : ''}
                  `}
                >
                  {/* Left: Sequence, Title, Chapter, Pattern */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-accent shrink-0">
                        #{String(problem.sequence || 0).padStart(3, '0')}
                      </span>

                      <span className="text-sm font-bold text-foreground group-hover:text-accent transition-colors truncate">
                        {problem.title}
                      </span>

                      {/* Difficulty Badge */}
                      <span
                        className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border ${
                          problem.difficulty === 'easy'
                            ? 'text-easy border-easy/30 bg-easy/10'
                            : problem.difficulty === 'medium'
                            ? 'text-medium border-medium/30 bg-medium/10'
                            : 'text-hard border-hard/30 bg-hard/10'
                        }`}
                      >
                        {problem.difficulty}
                      </span>

                      {/* Chapter / Pattern Tag */}
                      {problem.chapter && (
                        <span className="text-[10px] text-muted bg-surface-2 px-1.5 py-0.2 rounded border border-card-edge">
                          {problem.chapter} · {problem.pattern}
                        </span>
                      )}
                    </div>

                    {/* Company Tags */}
                    {problem.companyTags && problem.companyTags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 mt-1.5">
                        <span className="text-[10px] text-muted/80">Asked by:</span>
                        {problem.companyTags.map((comp) => (
                          <span
                            key={comp}
                            className="text-[10px] font-medium text-foreground/80 bg-surface px-1.5 py-0.2 rounded border border-line"
                          >
                            {comp}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right: Article link, Video link, Status Dropdown, Solve Button */}
                  <div className="flex items-center gap-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {/* Article Editorial Link */}
                    {problem.articleUrl && (
                      <a
                        href={problem.articleUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Read Editorial Article"
                        className="p-1.5 rounded-lg border border-line hover:border-accent/40 bg-surface-2 text-muted hover:text-foreground transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {/* Video Solution Link */}
                    {problem.videoUrl && (
                      <a
                        href={problem.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        title="Watch Video Solution"
                        className="p-1.5 rounded-lg border border-line hover:border-red-500/40 bg-surface-2 text-muted hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {/* Status Dropdown Selector */}
                    <div className="relative">
                      <select
                        value={problem.status || 'Not Attempted'}
                        onChange={(e) => handleStatusChange(problem.id || problem._id, e.target.value, e)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border cursor-pointer appearance-none pr-6 focus:outline-none transition-colors ${
                          isSolved
                            ? 'bg-easy/10 border-easy/30 text-easy'
                            : problem.status === 'In Progress'
                            ? 'bg-medium/10 border-medium/30 text-medium'
                            : problem.status === 'Revisit'
                            ? 'bg-amber-400/10 border-amber-400/30 text-amber-400'
                            : 'bg-surface-2 border-card-edge text-muted hover:text-foreground'
                        }`}
                      >
                        <option value="Not Attempted">Not Attempted</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Revisit">Revisit</option>
                        <option value="Solved">Solved</option>
                      </select>
                      <ChevronDown className="w-3 h-3 text-muted pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2" />
                    </div>

                    {/* Solve in Compiler Button */}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProblem(problem.id || problem._id);
                        onClose();
                      }}
                      className="btn-primary h-7 px-2.5 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3 h-3" />
                      <span>Solve</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <div className="px-5 py-3 border-t border-card-edge bg-surface flex items-center justify-between text-xs text-muted shrink-0">
          <span>
            Showing <strong className="text-foreground">{filteredProblems.length}</strong> of{' '}
            <strong className="text-foreground">{problems.length}</strong> placement questions
          </span>
          <span className="font-mono text-[11px] text-muted/70">
            Click "Solve" to load any question directly into the CodeFolio Compiler.
          </span>
        </div>
      </div>

      {/* ── CSV Import & Google Sheet Sync Modal ────────────────────────────── */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div
            data-lenis-prevent="true"
            data-scroll-pane="true"
            className="w-full max-w-lg bg-surface border border-card-edge rounded-2xl shadow-2xl overflow-hidden animate-scale-in"
          >
            <div className="flex items-center justify-between p-4 border-b border-card-edge bg-surface-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-accent" />
                <h3 className="text-sm font-bold text-foreground">Import Placement DSA Sheet</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 text-muted hover:text-foreground rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
              {/* Tab Selector: Sync Google Sheet vs Upload CSV */}
              <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-xl border border-card-edge text-xs">
                <button
                  type="button"
                  onClick={() => setActiveImportTab('sheet')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    activeImportTab === 'sheet'
                      ? 'bg-surface text-accent font-bold shadow-xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  Sync Google Sheet
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImportTab('csv')}
                  className={`flex-1 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                    activeImportTab === 'csv'
                      ? 'bg-surface text-accent font-bold shadow-xs'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  Upload CSV File / Paste
                </button>
              </div>

              {activeImportTab === 'sheet' ? (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-foreground block">
                    Google Sheet Export URL
                  </label>
                  <input
                    type="url"
                    value={sheetUrlInput}
                    onChange={(e) => setSheetUrlInput(e.target.value)}
                    required
                    className="w-full p-2.5 text-xs bg-surface-2 border border-line rounded-xl text-foreground font-mono focus:outline-none focus:border-accent"
                    placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv..."
                  />
                  <p className="text-[11px] text-muted">
                    Preconfigured with your Sunstone PRIME 150 Sheet. Automatically fetches live questions, topics, companies, and links.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Upload CSV File
                    </label>
                    <input
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleFileUpload}
                      className="block w-full text-xs text-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-surface-2 file:text-accent hover:file:bg-accent/20 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground block mb-1">
                      Or Paste CSV Text
                    </label>
                    <textarea
                      rows={5}
                      value={csvTextInput}
                      onChange={(e) => setCsvTextInput(e.target.value)}
                      placeholder="Sequence,Problem Name,Difficulty,Top Companies,Article,Video Solution,Status..."
                      className="w-full p-2.5 text-xs bg-surface-2 border border-line rounded-xl text-foreground font-mono focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>
              )}

              {/* Overwrite Status Checkbox */}
              <label className="flex items-start gap-2.5 cursor-pointer pt-1 text-xs">
                <input
                  type="checkbox"
                  checked={overwriteStatusOption}
                  onChange={(e) => setOverwriteStatusOption(e.target.checked)}
                  className="mt-0.5 rounded border-line text-accent focus:ring-accent"
                />
                <span className="text-text-secondary leading-snug">
                  Overwrite existing question statuses with sheet status (Default preserves your current practice progress while updating metadata).
                </span>
              </label>

              {/* Duplicate Prevention Note */}
              <div className="p-3 rounded-xl bg-accent/10 border border-accent/25 text-xs text-accent">
                <strong>Duplicate Safe:</strong> Matches questions by name. Existing records will be safely updated with latest company tags and links without creating duplicates.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="btn-secondary h-8 px-3 text-xs font-medium cursor-pointer"
                  disabled={importing}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={importing}
                  className="btn-primary h-8 px-4 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {importing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing…</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Start Import</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
