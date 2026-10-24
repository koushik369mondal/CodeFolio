import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Cpu,
  Search,
  ChevronDown,
  Terminal,
  History,
  Code2,
  Copy,
  Check,
  Maximize2,
  Minimize2,
  Flame,
  ArrowRight,
  Filter,
  Briefcase,
  BookOpen,
  Video,
  ExternalLink,
  Bookmark,
} from 'lucide-react';
import {
  fetchCompilerProblems,
  fetchCompilerProblemById,
  runCompilerCode,
  submitCompilerSolution,
  fetchProblemSubmissions,
  saveCodeDraft,
  updatePlacementProblemStatus,
} from '../api/compiler';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import Badge from '../components/ui/Badge';
import PlacementPracticeModal from '../components/compiler/PlacementPracticeModal';

const LANGUAGES = [
  { id: 'python', label: 'Python 3', monaco: 'python', ext: 'py' },
  { id: 'cpp', label: 'C++ (GCC)', monaco: 'cpp', ext: 'cpp' },
  { id: 'java', label: 'Java (JDK)', monaco: 'java', ext: 'java' },
  { id: 'javascript', label: 'JavaScript (Node)', monaco: 'javascript', ext: 'js' },
];

const DEFAULT_STARTER_CODES = {
  python: `# Write your solution here\nimport sys\n\ndef main():\n    line = sys.stdin.read().strip()\n    print("Hello from Python")\n\nif __name__ == "__main__":\n    main()\n`,
  cpp: `// Write your solution here\n#include <iostream>\n\nusing namespace std;\n\nint main() {\n    cout << "Hello from C++" << endl;\n    return 0;\n}\n`,
  java: `// Main class name must be 'Main'\nimport java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java");\n    }\n}\n`,
  javascript: `// Write your solution here\nconst fs = require('fs');\n\nfunction main() {\n    console.log("Hello from JavaScript");\n}\n\nmain();\n`,
};

const CompilerPage = () => {
  const { id: routeProblemId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { isDark } = useTheme();

  // Problem Catalog State
  const [problems, setProblems] = useState([]);
  const [loadingProblems, setLoadingProblems] = useState(true);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [loadingProblemDetail, setLoadingProblemDetail] = useState(false);
  const [isProblemPickerOpen, setIsProblemPickerOpen] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('all');

  // Editor State
  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);

  // Left Panel Tabs: 'description' | 'submissions'
  const [leftTab, setLeftTab] = useState('description');
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);

  // Bottom Console Tabs: 'testcases' | 'result'
  const [consoleTab, setConsoleTab] = useState('testcases');
  const [selectedTestCaseIdx, setSelectedTestCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [useCustomInput, setUseCustomInput] = useState(false);

  // Execution & Submissions
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Mobile layout tab switcher: 'problem' | 'code' | 'console'
  const [mobileTab, setMobileTab] = useState('code');

  // Placement Practice Sheet Modal State
  const [isPlacementPracticeOpen, setIsPlacementPracticeOpen] = useState(false);

  const editorRef = useRef(null);
  const monacoRef = useRef(null);
  const autoSaveTimeoutRef = useRef(null);

  // Update placement problem status handler
  const handleUpdateProblemStatus = async (newStatus) => {
    if (!selectedProblem?.id) return;
    try {
      setSelectedProblem((prev) => ({ ...prev, status: newStatus }));
      await updatePlacementProblemStatus(selectedProblem.id, { status: newStatus });
      showToast(`Problem status updated to "${newStatus}"`, 'success');
    } catch (err) {
      console.error('Failed to update problem status:', err);
      showToast('Could not update problem status', 'error');
    }
  };

  // 1. Load Problem Library
  const loadProblemList = useCallback(async () => {
    try {
      setLoadingProblems(true);
      const res = await fetchCompilerProblems();
      if (res?.success && Array.isArray(res.data)) {
        setProblems(res.data);
        return res.data;
      }
    } catch (err) {
      console.error('Failed to load compiler problems:', err);
      showToast('Could not load compiler problem catalog', 'error');
    } finally {
      setLoadingProblems(false);
    }
    return [];
  }, [showToast]);

  // 2. Load Single Problem Detail
  const loadProblemDetail = useCallback(
    async (problemId) => {
      try {
        setLoadingProblemDetail(true);
        const res = await fetchCompilerProblemById(problemId);
        if (res?.success && res.data) {
          const p = res.data;
          setSelectedProblem(p);
          document.title = `${p.title} · Compiler · CodeFolio`;

          // Set active starter or draft code
          const savedDraft = p.drafts?.[language];
          const starter = p.starterCode?.[language] || DEFAULT_STARTER_CODES[language];
          setCode(savedDraft || starter);

          // Reset execution views
          setRunResult(null);
          setSubmissionResult(null);
          setSelectedTestCaseIdx(0);
          setUseCustomInput(false);
          if (p.sampleTestCases?.[0]) {
            setCustomInput(p.sampleTestCases[0].input || '');
          }
        }
      } catch (err) {
        console.error('Failed to load problem detail:', err);
        showToast('Problem could not be loaded', 'error');
      } finally {
        setLoadingProblemDetail(false);
      }
    },
    [language, showToast]
  );

  // Initial Load: Problem List and Select Problem
  useEffect(() => {
    loadProblemList().then((list) => {
      if (list && list.length > 0) {
        const targetId = routeProblemId || list[0].id;
        loadProblemDetail(targetId);
      }
    });
  }, [routeProblemId, loadProblemList, loadProblemDetail]);

  // Language Change: update editor code to draft or starter code
  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    if (!selectedProblem) return;

    const savedDraft = selectedProblem.drafts?.[newLang];
    const starter = selectedProblem.starterCode?.[newLang] || DEFAULT_STARTER_CODES[newLang];
    setCode(savedDraft || starter);
  };

  // Editor Mount: Configure themes and monaco options
  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;

    // Define custom dark slate theme
    monaco.editor.defineTheme('codefolio-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'f97316', fontStyle: 'bold' },
        { token: 'string', foreground: '34d399' },
        { token: 'number', foreground: '38bdf8' },
        { token: 'type', foreground: 'fbbf24' },
      ],
      colors: {
        'editor.background': '#16171b',
        'editor.foreground': '#f4f4f6',
        'editor.lineHighlightBackground': '#1e2026',
        'editorCursor.foreground': '#f97316',
        'editorWhitespace.foreground': '#2e3039',
        'editorIndentGuide.background': '#262833',
        'editorIndentGuide.activeBackground': '#434759',
        'editor.selectionBackground': '#f9731633',
      },
    });

    // Define clean light theme inspired by LeetCode and ChaiUI
    monaco.editor.defineTheme('codefolio-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '64748b', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'e85d3f', fontStyle: 'bold' },
        { token: 'string', foreground: '008a70' },
        { token: 'number', foreground: '0284c7' },
        { token: 'type', foreground: 'b45309' },
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#0f172a',
        'editor.lineHighlightBackground': '#f8fafc',
        'editorCursor.foreground': '#e85d3f',
        'editorWhitespace.foreground': '#e2e8f0',
        'editorIndentGuide.background': '#e2e8f0',
        'editorIndentGuide.activeBackground': '#94a3b8',
        'editor.selectionBackground': '#e85d3f20',
      },
    });

    monacoRef.current = monaco;
    monaco.editor.setTheme(isDark ? 'codefolio-dark' : 'codefolio-light');
  };

  // Sync Monaco editor theme whenever user toggles light/dark mode
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(isDark ? 'codefolio-dark' : 'codefolio-light');
    }
  }, [isDark]);

  // Auto-Save Draft (debounced 1.2s)
  const handleCodeChange = (newVal) => {
    const val = newVal || '';
    setCode(val);

    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    if (selectedProblem?.id) {
      autoSaveTimeoutRef.current = setTimeout(() => {
        saveCodeDraft(selectedProblem.id, language, val).catch(() => {});
      }, 1200);
    }
  };

  // Reset to starter code template
  const handleResetStarterCode = () => {
    if (!selectedProblem) return;
    const starter = selectedProblem.starterCode?.[language] || DEFAULT_STARTER_CODES[language];
    setCode(starter);
    showToast('Code reset to problem starter template', 'info');
  };

  // Run Code (Against custom input or sample testcase)
  const handleRunCode = async () => {
    if (!code.trim()) {
      showToast('Please write some code before running', 'warning');
      return;
    }

    let stdin = '';
    if (useCustomInput) {
      stdin = customInput;
    } else if (selectedProblem?.sampleTestCases?.[selectedTestCaseIdx]) {
      stdin = selectedProblem.sampleTestCases[selectedTestCaseIdx].input || '';
    }

    try {
      setIsRunning(true);
      setConsoleTab('result');
      setMobileTab('console');

      const res = await runCompilerCode({
        code,
        language,
        stdin,
      });

      if (res?.success) {
        setRunResult(res.data);
        setSubmissionResult(null);
      }
    } catch (err) {
      console.error('Run failed:', err);
      showToast(err.response?.data?.message || 'Code execution failed', 'error');
    } finally {
      setIsRunning(false);
    }
  };

  // Submit Solution (Evaluates all test cases & persists in database)
  const handleSubmitSolution = async () => {
    if (!selectedProblem) return;
    if (!code.trim()) {
      showToast('Please enter your solution before submitting', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      setConsoleTab('result');
      setMobileTab('console');

      const res = await submitCompilerSolution({
        problemId: selectedProblem.id,
        code,
        language,
      });

      if (res?.success) {
        const sub = res.data;
        setSubmissionResult(sub);
        setRunResult(null);

        if (sub.status === 'Accepted') {
          showToast('Accepted! All test cases passed!', 'success');
          // Refresh problem list to show solved checkmark
          loadProblemList();
        } else {
          showToast(`${sub.status}: ${sub.testCasesPassed}/${sub.totalTestCases} passed`, 'warning');
        }

        // If submissions tab was visited, refresh history
        if (leftTab === 'submissions') {
          loadSubmissions();
        }
      }
    } catch (err) {
      console.error('Submission failed:', err);
      showToast(err.response?.data?.message || 'Submission failed', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Load Submissions History
  const loadSubmissions = useCallback(async () => {
    if (!selectedProblem?.id) return;
    try {
      setLoadingSubmissions(true);
      const res = await fetchProblemSubmissions(selectedProblem.id);
      if (res?.success) {
        setSubmissions(res.data || []);
      }
    } catch (err) {
      console.error('Failed to load submissions:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  }, [selectedProblem?.id]);

  useEffect(() => {
    if (leftTab === 'submissions') {
      loadSubmissions();
    }
  }, [leftTab, loadSubmissions]);

  // Copy code snippet helper
  const handleCopyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filtered problems for quick switcher
  const filteredProblems = problems.filter((p) => {
    const matchSearch =
      !searchFilter ||
      p.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      p.topics?.some((t) => t.toLowerCase().includes(searchFilter.toLowerCase()));
    const matchDifficulty =
      difficultyFilter === 'all' || p.difficulty.toLowerCase() === difficultyFilter.toLowerCase();
    return matchSearch && matchDifficulty;
  });

  return (
    <div
      data-lenis-prevent="true"
      data-scroll-pane="true"
      className={`flex flex-col w-full h-full bg-background text-foreground overflow-hidden ${
        isFullScreen ? 'fixed inset-0 z-50 m-0' : ''
      }`}
    >
      {/* ── Top Workspace Header ─────────────────────────────────────────── */}
      <header className="flex items-center justify-between h-13 px-4 border-b border-card-edge bg-surface shrink-0 z-20">
        {/* Left: Problem Selector Dropdown */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsProblemPickerOpen(!isProblemPickerOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-card-edge hover:border-accent/40 bg-surface-2 text-xs font-semibold text-foreground transition-all cursor-pointer group"
            >
              <Terminal className="w-3.5 h-3.5 text-accent shrink-0" />
              <span className="truncate max-w-[160px] sm:max-w-[260px]">
                {selectedProblem?.title || 'Select Problem'}
              </span>
              {selectedProblem && (
                <span
                  className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border ${
                    selectedProblem.difficulty === 'easy'
                      ? 'text-easy border-easy/30'
                      : selectedProblem.difficulty === 'medium'
                      ? 'text-medium border-medium/30'
                      : 'text-hard border-hard/30'
                  }`}
                >
                  {selectedProblem.difficulty}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-muted group-hover:text-foreground transition-transform shrink-0" />
            </button>

            {/* Problem Library Popover Dialog */}
            {isProblemPickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs"
                  onClick={() => setIsProblemPickerOpen(false)}
                />
                <div className="absolute left-0 top-full mt-2 w-[340px] sm:w-[420px] max-h-[460px] bg-surface rounded-xl border border-card-edge shadow-2xl z-50 flex flex-col overflow-hidden animate-scale-in">
                  <div className="p-3 border-b border-card-edge bg-surface-2/60">
                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder="Search problems, topics, algorithms..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface border border-line rounded-lg text-foreground placeholder:text-muted focus:outline-none focus:border-accent"
                        autoFocus
                      />
                    </div>
                    {/* Difficulty Pill Filter */}
                    <div className="flex items-center gap-1.5">
                      {['all', 'easy', 'medium', 'hard'].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficultyFilter(d)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono capitalize transition-colors ${
                            difficultyFilter === d
                              ? 'bg-accent text-white font-semibold'
                              : 'bg-surface text-muted hover:text-foreground'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Problem items list */}
                  <div className="flex-1 overflow-y-auto divide-y divide-card-edge/50">
                    {filteredProblems.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted">
                        No problems match your search criteria.
                      </div>
                    ) : (
                      filteredProblems.map((p) => {
                        const isCurrent = p.id === selectedProblem?.id;
                        const isAccepted = p.status === 'Accepted';
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setIsProblemPickerOpen(false);
                              navigate(`/compiler/${p.id}`);
                              loadProblemDetail(p.id);
                            }}
                            className={`w-full text-left p-3 hover:bg-surface-2/80 transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                              isCurrent ? 'bg-accent/10 border-l-2 border-accent' : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-foreground truncate">
                                  {p.title}
                                </span>
                                {isAccepted && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-easy shrink-0" />
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span
                                  className={`text-[10px] font-mono uppercase px-1.5 rounded ${
                                    p.difficulty === 'easy'
                                      ? 'text-easy bg-easy/10'
                                      : p.difficulty === 'medium'
                                      ? 'text-medium bg-medium/10'
                                      : 'text-hard bg-hard/10'
                                  }`}
                                >
                                  {p.difficulty}
                                </span>
                                {(p.topics || []).slice(0, 2).map((t) => (
                                  <span
                                    key={t}
                                    className="text-[10px] text-muted bg-surface-2 px-1.5 rounded"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-muted/70 shrink-0">
                              {p.submissionCount > 0 ? `${p.submissionCount} subs` : 'New'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Quick Problem Switcher Next/Prev */}
          <div className="hidden sm:flex items-center gap-1 text-muted text-xs">
            <span className="font-mono text-[11px] text-muted/80">
              {problems.findIndex((p) => p.id === selectedProblem?.id) + 1} / {problems.length}
            </span>
          </div>

          {/* Placement Practice PRIME 150 Sheet Button */}
          <button
            type="button"
            onClick={() => setIsPlacementPracticeOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-accent/40 bg-accent/10 hover:bg-accent/20 text-accent text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
            title="Open Placement Practice - PRIME 150 DSA Sheet"
          >
            <Briefcase className="w-3.5 h-3.5 text-accent" />
            <span className="hidden md:inline">Placement Practice</span>
            <span className="md:hidden">Placement</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-accent/20 text-accent border border-accent/30 font-bold">
              150 Qs
            </span>
          </button>
        </div>

        {/* Center: Language Dropdown Selector */}
        <div className="relative inline-flex items-center">
          <div className="relative flex items-center">
            <Code2 className="w-3.5 h-3.5 text-accent pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2" />
            <select
              id="compiler-language-select"
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="appearance-none bg-surface-2 hover:bg-surface-3 text-text font-medium text-xs rounded-lg pl-8 pr-8 py-1.5 border border-line focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent cursor-pointer transition-colors shadow-xs"
              title="Select programming language"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.id} value={lang.id} className="bg-surface text-text py-1">
                  {lang.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Right Actions: Reset, Run, Submit */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetStarterCode}
            title="Reset code to starter template"
            className="p-1.5 text-muted hover:text-foreground hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            title="Copy current code"
            className="p-1.5 text-muted hover:text-foreground hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-easy" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsFullScreen(!isFullScreen)}
            title={isFullScreen ? 'Exit full screen' : 'Full screen workspace'}
            className="hidden sm:block p-1.5 text-muted hover:text-foreground hover:bg-surface-2 rounded-lg transition-colors cursor-pointer"
          >
            {isFullScreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Run Code Button */}
          <button
            type="button"
            disabled={isRunning || isSubmitting}
            onClick={handleRunCode}
            className="btn-secondary h-8 px-3 text-xs font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isRunning ? (
              <>
                <span className="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                <span>Running…</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3 fill-current text-accent" />
                <span>Run</span>
              </>
            )}
          </button>

          {/* Submit Solution Button */}
          <button
            type="button"
            disabled={isSubmitting || isRunning}
            onClick={handleSubmitSolution}
            className="btn-primary h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                <span>Grading…</span>
              </>
            ) : (
              <>
                <Send className="w-3 h-3" />
                <span>Submit</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ── Mobile Layout Navigation Strip (Hidden on Desktop) ────────────── */}
      <div className="flex md:hidden items-center border-b border-card-edge bg-surface-2 px-3 py-1 gap-1 text-xs">
        <button
          type="button"
          onClick={() => setMobileTab('problem')}
          className={`flex-1 py-1.5 rounded font-medium text-center ${
            mobileTab === 'problem' ? 'bg-surface text-accent font-semibold' : 'text-muted'
          }`}
        >
          Description
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('code')}
          className={`flex-1 py-1.5 rounded font-medium text-center ${
            mobileTab === 'code' ? 'bg-surface text-accent font-semibold' : 'text-muted'
          }`}
        >
          Code
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('console')}
          className={`flex-1 py-1.5 rounded font-medium text-center ${
            mobileTab === 'console' ? 'bg-surface text-accent font-semibold' : 'text-muted'
          }`}
        >
          Console
        </button>
      </div>

      {/* ── Main Split Workspace ─────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* ── Left Pane: Problem Description & Submissions ────────────────── */}
        <div
          data-lenis-prevent="true"
          data-scroll-pane="true"
          className={`
            w-full md:w-[45%] lg:w-[42%] flex flex-col min-h-0 bg-surface border-r border-card-edge overflow-hidden
            ${mobileTab === 'problem' ? 'flex' : 'hidden md:flex'}
          `}
        >
          {/* Left Tabs */}
          <div className="flex items-center gap-2 px-4 border-b border-card-edge bg-surface-2/40 h-10 shrink-0">
            <button
              type="button"
              onClick={() => setLeftTab('description')}
              className={`text-xs font-semibold py-2 border-b-2 transition-colors cursor-pointer ${
                leftTab === 'description'
                  ? 'border-accent text-accent'
                  : 'border-transparent text-muted hover:text-foreground'
              }`}
            >
              Description
            </button>
            <button
              type="button"
              onClick={() => setLeftTab('submissions')}
              className={`text-xs font-semibold py-2 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                leftTab === 'submissions'
                  ? 'border-accent text-accent'
                  : 'border-transparent text-muted hover:text-foreground'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Submissions</span>
            </button>
          </div>

          {/* Left Content Area */}
          <div
            data-lenis-prevent="true"
            data-scroll-pane="true"
            className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-6 custom-scrollbar"
          >
            {loadingProblemDetail ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-6 w-3/4 shimmer rounded" />
                <div className="h-4 w-1/4 shimmer rounded" />
                <div className="h-20 w-full shimmer rounded-lg" />
                <div className="h-32 w-full shimmer rounded-lg" />
              </div>
            ) : leftTab === 'description' && selectedProblem ? (
              <>
                {/* Title and Metadata */}
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {selectedProblem.sequence > 0 && (
                        <span className="text-xs font-mono font-bold text-accent px-1.5 py-0.5 rounded bg-accent/10 border border-accent/25">
                          #{String(selectedProblem.sequence).padStart(3, '0')}
                        </span>
                      )}
                      <h1 className="text-xl font-bold tracking-tight text-foreground">
                        {selectedProblem.title}
                      </h1>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span
                      className={`text-xs font-mono uppercase px-2 py-0.5 rounded-full border ${
                        selectedProblem.difficulty === 'easy'
                          ? 'text-easy border-easy/30 bg-easy/10'
                          : selectedProblem.difficulty === 'medium'
                          ? 'text-medium border-medium/30 bg-medium/10'
                          : 'text-hard border-hard/30 bg-hard/10'
                      }`}
                    >
                      {selectedProblem.difficulty}
                    </span>

                    {selectedProblem.chapter && (
                      <span className="text-xs text-muted bg-surface-2 px-2 py-0.5 rounded-md border border-card-edge">
                        {selectedProblem.chapter} {selectedProblem.pattern ? `· ${selectedProblem.pattern}` : ''}
                      </span>
                    )}

                    {(selectedProblem.topics || [])
                      .filter((t) => t !== selectedProblem.chapter && t !== selectedProblem.pattern)
                      .map((topic) => (
                        <span
                          key={topic}
                          className="text-xs text-muted bg-surface-2 px-2 py-0.5 rounded-md border border-card-edge"
                        >
                          {topic}
                        </span>
                      ))}
                  </div>

                  {/* Placement Practice Info Strip (Companies, Article, Video, Status) */}
                  {(selectedProblem.companyTags?.length > 0 ||
                    selectedProblem.articleUrl ||
                    selectedProblem.videoUrl) && (
                    <div className="mt-3 p-3 rounded-xl bg-surface-2/60 border border-card-edge space-y-2.5">
                      {/* Top Companies Asked By */}
                      {selectedProblem.companyTags?.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-muted font-medium text-[11px]">Asked By:</span>
                          {selectedProblem.companyTags.map((company) => (
                            <span
                              key={company}
                              className="px-2 py-0.5 rounded-md bg-surface border border-line text-xs font-medium text-foreground shadow-2xs"
                            >
                              {company}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Editorial Article, Video Solution & Practice Status Selector */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-card-edge/60">
                        <div className="flex items-center gap-2">
                          {selectedProblem.articleUrl && (
                            <a
                              href={selectedProblem.articleUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-line hover:border-accent text-text-secondary hover:text-text transition-colors"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-accent" />
                              <span>Article</span>
                              <ExternalLink className="w-3 h-3 opacity-60" />
                            </a>
                          )}

                          {selectedProblem.videoUrl && (
                            <a
                              href={selectedProblem.videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-surface border border-line hover:border-red-500 text-text-secondary hover:text-red-400 transition-colors"
                            >
                              <Video className="w-3.5 h-3.5 text-red-500" />
                              <span>Video Solution</span>
                              <ExternalLink className="w-3 h-3 opacity-60" />
                            </a>
                          )}
                        </div>

                        {/* Status Toggle */}
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-muted">Status:</span>
                          <select
                            value={selectedProblem.status || 'Not Attempted'}
                            onChange={(e) => handleUpdateProblemStatus(e.target.value)}
                            className="text-xs font-semibold px-2 py-1 rounded-lg bg-surface border border-card-edge text-foreground focus:outline-none focus:border-accent cursor-pointer"
                          >
                            <option value="Not Attempted">Not Attempted</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Revisit">Revisit</option>
                            <option value="Solved">Solved</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Problem Statement */}
                <div className="text-xs sm:text-sm text-text-secondary leading-relaxed whitespace-pre-line font-sans">
                  {selectedProblem.description}
                </div>

                {/* Examples */}
                {selectedProblem.examples && selectedProblem.examples.length > 0 && (
                  <div className="space-y-3.5">
                    <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-muted">
                      Examples
                    </h3>
                    {selectedProblem.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl border border-card-edge bg-surface-2/60 space-y-2 text-xs font-mono"
                      >
                        <div className="font-sans font-semibold text-text">Example {idx + 1}</div>
                        <div>
                          <span className="text-muted block text-[11px]">Input:</span>
                          <pre className="p-2 mt-1 rounded-lg bg-surface-2 border border-line text-easy overflow-x-auto whitespace-pre-wrap">
                            {ex.input}
                          </pre>
                        </div>
                        <div>
                          <span className="text-muted block text-[11px]">Output:</span>
                          <pre className="p-2 mt-1 rounded-lg bg-surface-2 border border-line text-medium overflow-x-auto whitespace-pre-wrap">
                            {ex.output}
                          </pre>
                        </div>
                        {ex.explanation && (
                          <div className="font-sans text-xs text-muted pt-1">
                            <span className="font-medium text-foreground">Explanation: </span>
                            {ex.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Constraints */}
                {selectedProblem.constraints && selectedProblem.constraints.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-muted">
                      Constraints
                    </h3>
                    <ul className="list-disc list-inside space-y-1 text-xs font-mono text-muted">
                      {selectedProblem.constraints.map((c, i) => (
                        <li key={i}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              /* Submissions Tab */
              <div className="space-y-3">
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-muted">
                  Submission History
                </h3>
                {loadingSubmissions ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-12 w-full shimmer rounded-lg" />
                    <div className="h-12 w-full shimmer rounded-lg" />
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted border border-dashed border-line rounded-xl">
                    No submissions recorded for this problem yet. Submit your code to see results here!
                  </div>
                ) : (
                  submissions.map((sub) => {
                    const isAccepted = sub.status === 'Accepted';
                    return (
                      <div
                        key={sub.id || sub._id}
                        className="p-3 rounded-xl border border-card-edge bg-surface-2/60 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold ${
                                isAccepted ? 'text-easy' : 'text-danger'
                              }`}
                            >
                              {sub.status}
                            </span>
                            <span className="text-[10px] font-mono uppercase text-muted bg-surface px-1.5 py-0.5 rounded border border-card-edge">
                              {sub.language}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted flex items-center gap-3 mt-1 font-mono">
                            <span>{sub.runtime} ms</span>
                            <span>{sub.memory} KB</span>
                            <span>{new Date(sub.submittedAt).toLocaleDateString()}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setCode(sub.code);
                            setLanguage(sub.language);
                            setMobileTab('code');
                            showToast('Loaded submission into code editor', 'info');
                          }}
                          className="px-2.5 py-1 text-xs text-accent hover:text-accent-hover font-medium cursor-pointer"
                        >
                          Load code
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Pane: Monaco Editor & Output Console ──────────────────── */}
        <div
          className={`
            flex-1 min-h-0 flex flex-col bg-surface overflow-hidden
            ${mobileTab !== 'problem' ? 'flex' : 'hidden md:flex'}
          `}
        >
          {/* Monaco Editor Container */}
          <div
            data-lenis-prevent="true"
            data-scroll-pane="true"
            className={`
              flex-1 min-h-0 relative overflow-hidden
              ${mobileTab === 'console' ? 'hidden md:block' : 'block'}
            `}
          >
            <Editor
              height="100%"
              language={LANGUAGES.find((l) => l.id === language)?.monaco || 'python'}
              value={code}
              onChange={handleCodeChange}
              onMount={handleEditorDidMount}
              options={{
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                fontSize: 13,
                lineHeight: 20,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorBlinking: 'smooth',
                cursorSmoothCaretAnimation: 'on',
                formatOnPaste: true,
                tabSize: 4,
                automaticLayout: true,
                padding: { top: 12, bottom: 12 },
              }}
            />
          </div>

          {/* ── Bottom Console Panel ────────────────────────────────────────── */}
          <div
            data-lenis-prevent="true"
            data-scroll-pane="true"
            className={`
              h-[240px] md:h-[260px] border-t border-card-edge bg-surface-2/40 flex flex-col shrink-0 min-h-0 overflow-hidden
              ${mobileTab === 'code' ? 'hidden md:flex' : 'flex'}
            `}
          >
            {/* Console Tabs */}
            <div className="flex items-center justify-between px-3 h-9 border-b border-card-edge bg-surface-2/70 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConsoleTab('testcases')}
                  className={`text-xs font-semibold px-2 py-1 rounded transition-colors cursor-pointer ${
                    consoleTab === 'testcases'
                      ? 'bg-surface text-accent font-bold'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  Testcases
                </button>
                <button
                  type="button"
                  onClick={() => setConsoleTab('result')}
                  className={`text-xs font-semibold px-2 py-1 rounded transition-colors cursor-pointer flex items-center gap-1.5 ${
                    consoleTab === 'result'
                      ? 'bg-surface text-accent font-bold'
                      : 'text-muted hover:text-foreground'
                  }`}
                >
                  <Terminal className="w-3 h-3" />
                  <span>Test Results</span>
                  {(runResult || submissionResult) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                  )}
                </button>
              </div>

              {/* Console Quick Metrics (if available) */}
              {(submissionResult || runResult) && (
                <div className="flex items-center gap-3 text-[11px] font-mono text-muted">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-accent" />
                    <span>{(submissionResult || runResult).runtime}ms</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Cpu className="w-3 h-3 text-accent" />
                    <span>{(submissionResult || runResult).memory}KB</span>
                  </span>
                </div>
              )}
            </div>

            {/* Console Content */}
            <div
              data-lenis-prevent="true"
              data-scroll-pane="true"
              className="flex-1 min-h-0 overflow-y-auto p-3 text-xs font-mono custom-scrollbar"
            >
              {consoleTab === 'testcases' ? (
                <div className="space-y-3">
                  {/* Testcase Pills */}
                  <div className="flex items-center gap-2">
                    {(selectedProblem?.sampleTestCases || []).map((tc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setUseCustomInput(false);
                          setSelectedTestCaseIdx(idx);
                        }}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                          !useCustomInput && selectedTestCaseIdx === idx
                            ? 'bg-accent/20 text-accent border border-accent/30 font-semibold'
                            : 'bg-surface-2 text-muted hover:text-foreground border border-card-edge'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setUseCustomInput(true)}
                      className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                        useCustomInput
                          ? 'bg-accent/20 text-accent border border-accent/30 font-semibold'
                          : 'bg-surface-2 text-muted hover:text-foreground border border-card-edge'
                      }`}
                    >
                      Custom Input
                    </button>
                  </div>

                  {/* Input view */}
                  <div>
                    <span className="text-muted block text-[11px] mb-1">Standard Input (stdin):</span>
                    {useCustomInput ? (
                      <textarea
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Enter custom standard input..."
                        rows={4}
                        className="w-full p-2.5 rounded-lg bg-surface border border-line text-text font-mono text-xs focus:outline-none focus:border-accent"
                      />
                    ) : (
                      <pre className="p-2.5 rounded-lg bg-surface border border-line text-easy font-mono text-xs overflow-x-auto whitespace-pre-wrap">
                        {selectedProblem?.sampleTestCases?.[selectedTestCaseIdx]?.input || 'No input'}
                      </pre>
                    )}
                  </div>
                </div>
              ) : (
                /* Execution & Submission Result Output */
                <div className="space-y-3">
                  {submissionResult ? (
                    /* Submission Grading Output */
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {submissionResult.status === 'Accepted' ? (
                            <CheckCircle2 className="w-5 h-5 text-easy" />
                          ) : (
                            <XCircle className="w-5 h-5 text-danger" />
                          )}
                          <span
                            className={`text-sm font-bold ${
                              submissionResult.status === 'Accepted' ? 'text-easy' : 'text-danger'
                            }`}
                          >
                            {submissionResult.status}
                          </span>
                        </div>
                        <span className="text-xs text-muted">
                          {submissionResult.testCasesPassed} / {submissionResult.totalTestCases} test cases passed
                        </span>
                      </div>

                      {/* Error Diagnostics */}
                      {submissionResult.errorMessage && (
                        <div className="p-2.5 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs whitespace-pre-wrap">
                          {submissionResult.errorMessage}
                        </div>
                      )}

                      {/* Details per test case */}
                      {submissionResult.details && submissionResult.details.length > 0 && (
                        <div className="space-y-2">
                          {submissionResult.details.map((d, i) => (
                            <div
                              key={i}
                              className={`p-2 rounded-lg border text-xs ${
                                d.passed
                                  ? 'bg-easy/5 border-easy/20 text-easy'
                                  : 'bg-danger/5 border-danger/20 text-danger'
                              }`}
                            >
                              <div className="flex items-center justify-between font-semibold">
                                <span>Testcase {i + 1}: {d.passed ? 'Passed' : 'Failed'}</span>
                                <span>{d.runtime}ms</span>
                              </div>
                              {!d.passed && !d.isHidden && (
                                <div className="mt-2 space-y-1 text-muted text-[11px]">
                                  <div>Expected: <span className="text-emerald-400 font-mono">{d.expectedOutput}</span></div>
                                  <div>Actual: <span className="text-danger font-mono">{d.actualOutput}</span></div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : runResult ? (
                    /* Single Run Output */
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={`font-bold ${
                            runResult.status === 'Success' ? 'text-easy' : 'text-danger'
                          }`}
                        >
                          {runResult.status}
                        </span>
                        <span className="text-muted text-[11px]">
                          Runtime: {runResult.runtime}ms | Memory: {runResult.memory}KB
                        </span>
                      </div>

                      {runResult.compileOutput && (
                        <div>
                          <span className="text-danger block font-semibold mb-1">Compilation Output:</span>
                          <pre className="p-2.5 rounded bg-black/50 text-danger whitespace-pre-wrap">
                            {runResult.compileOutput}
                          </pre>
                        </div>
                      )}

                      {runResult.stderr && (
                        <div>
                          <span className="text-danger block font-semibold mb-1">Runtime Stderr:</span>
                          <pre className="p-2.5 rounded bg-black/50 text-danger whitespace-pre-wrap">
                            {runResult.stderr}
                          </pre>
                        </div>
                      )}

                      <div>
                        <span className="text-muted block font-semibold mb-1">Standard Output (stdout):</span>
                        <pre className="p-2.5 rounded bg-black/50 text-emerald-400 whitespace-pre-wrap">
                          {runResult.stdout || '(No output produced)'}
                        </pre>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 text-center text-muted">
                      Click "Run" to test code against inputs or "Submit" to evaluate against all test cases.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Placement Practice PRIME 150 Sheet Modal ───────────────────────── */}
      <PlacementPracticeModal
        isOpen={isPlacementPracticeOpen}
        onClose={() => setIsPlacementPracticeOpen(false)}
        onSelectProblem={(problemId) => {
          navigate(`/compiler/${problemId}`);
          loadProblemDetail(problemId);
        }}
        activeProblemId={selectedProblem?.id}
      />
    </div>
  );
};

export default CompilerPage;
