import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchProblems } from '../../api/problems';
import { fetchPatterns } from '../../api/patterns';
import {
  Search,
  Plus,
  LayoutDashboard,
  FolderOpen,
  Brain,
  User,
  ExternalLink,
  ChevronRight,
  Command,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Tag,
  ArrowRight,
  Globe,
  X,
  Code2,
  Cpu,
  BarChart3,
  Settings,
  Terminal,
  Layers,
  Zap,
  CalendarDays,
} from 'lucide-react';

/* ── Platform styling constants ────────────────────────────────────── */
const PLATFORMS = {
  leetcode:   { label: 'LeetCode',   style: 'bg-accent/12 border-accent/25 text-accent' },
  codeforces: { label: 'Codeforces', style: 'text-[#2196F3] bg-[#2196F3]/10 border-[#2196F3]/25' },
  gfg:        { label: 'GFG',        style: 'bg-easy/12 border-easy/25 text-easy' },
  codechef:   { label: 'CodeChef',   style: 'text-[#D4A373] bg-[#8B572A]/15 border-[#8B572A]/30' },
  hackerrank: { label: 'HackerRank', style: 'bg-success/12 border-success/25 text-success' },
  atcoder:    { label: 'AtCoder',    style: 'bg-medium/12 border-medium/25 text-medium' },
  other:      { label: 'Custom',     style: 'bg-surface-2 border-line text-muted' },
};

/* ── Difficulty styling constants ──────────────────────────────────── */
const DIFFICULTY_CONFIG = {
  easy:   { text: 'text-easy',   bg: 'bg-easy/12 border-easy/25',     dot: 'bg-easy' },
  medium: { text: 'text-medium', bg: 'bg-medium/12 border-medium/25', dot: 'bg-medium' },
  hard:   { text: 'text-hard',   bg: 'bg-hard/12 border-hard/25',     dot: 'bg-hard' },
  Easy:   { text: 'text-easy',   bg: 'bg-easy/12 border-easy/25',     dot: 'bg-easy' },
  Medium: { text: 'text-medium', bg: 'bg-medium/12 border-medium/25', dot: 'bg-medium' },
  Hard:   { text: 'text-hard',   bg: 'bg-hard/12 border-hard/25',     dot: 'bg-hard' },
};

const CommandPalette = ({ isOpen, onClose, onOpenQuickAdd }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const [query, setQuery] = useState('');
  const [problems, setProblems] = useState([]);
  const [patterns, setPatterns] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Fetch problems and patterns when palette opens
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedIndex(0);
      return;
    }

    let isCancelled = false;
    const loadProblemsList = async () => {
      setIsLoading(true);
      try {
        const [probRes, patRes] = await Promise.all([
          fetchProblems({}).catch(() => ({ data: [] })),
          fetchPatterns({}).catch(() => ({ data: { patterns: [] } })),
        ]);
        if (!isCancelled) {
          setProblems(probRes?.data || []);
          setPatterns(patRes?.data?.patterns || []);
        }
      } catch (err) {
        console.error('Failed to load search index for command palette:', err);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    loadProblemsList();

    // Auto-focus search input
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [isOpen]);

  // Static quick actions
  const quickActions = useMemo(() => [
    {
      id: 'action-new-problem',
      type: 'action',
      title: 'New Problem',
      subtitle: 'Catalog a problem, assign topics & set target difficulty',
      icon: Plus,
      badge: 'Create',
      shortcut: 'N',
      action: () => {
        onClose();
        if (onOpenQuickAdd) onOpenQuickAdd();
      }
    },
    {
      id: 'action-dashboard',
      type: 'action',
      title: 'Overview',
      subtitle: 'Workspace velocity, solve rates, and telemetry dashboard',
      icon: LayoutDashboard,
      badge: 'Workspace',
      shortcut: 'O',
      action: () => {
        onClose();
        navigate('/overview');
      }
    },
    {
      id: 'action-compiler',
      type: 'action',
      title: 'Compiler',
      subtitle: 'Interactive Monaco code sandbox with Judge0 multi-language execution',
      icon: Terminal,
      badge: 'Workspace',
      shortcut: 'C',
      action: () => {
        onClose();
        navigate('/compiler');
      }
    },
    {
      id: 'action-problems',
      type: 'action',
      title: 'Problems',
      subtitle: 'Browse problem catalog with filters, search, and CSV export',
      icon: Code2,
      badge: 'Workspace',
      shortcut: 'P',
      action: () => {
        onClose();
        navigate('/problems');
      }
    },
    {
      id: 'action-sheets',
      type: 'action',
      title: 'Sheets',
      subtitle: 'Browse learning sheets including the 56-pattern DSA Pattern Sheet',
      icon: Layers,
      badge: 'Learning',
      shortcut: 'S',
      action: () => {
        onClose();
        navigate('/sheets');
      }
    },
    {
      id: 'action-patterns',
      type: 'action',
      title: 'Pattern Sheet',
      subtitle: 'All 56 DSA patterns & 112 LeetCode problems with progress tracking',
      icon: Layers,
      badge: 'Learning',
      shortcut: 'G',
      action: () => {
        onClose();
        navigate('/patterns');
      }
    },
    {
      id: 'action-daily-practice',
      type: 'action',
      title: 'Daily Practice',
      subtitle: 'Today’s scheduled patterns, revision queue & blind mixed practice',
      icon: Zap,
      badge: 'Learning',
      shortcut: 'D',
      action: () => {
        onClose();
        navigate('/daily-practice');
      }
    },
    {
      id: 'action-tracker',
      type: 'action',
      title: 'Daily Tracker',
      subtitle: 'Phase 1 (Pattern Learning) & Phase 2 (Mixed Practice) 45-day calendars',
      icon: CalendarDays,
      badge: 'Progress',
      shortcut: 'T',
      action: () => {
        onClose();
        navigate('/tracker');
      }
    },
    {
      id: 'action-revision',
      type: 'action',
      title: 'Review Queue',
      subtitle: 'Spaced repetition queue prioritized by memory curve',
      icon: RotateCcw,
      badge: 'Workspace',
      shortcut: 'R',
      action: () => {
        onClose();
        navigate('/review');
      }
    },
    {
      id: 'action-skills',
      type: 'action',
      title: 'Skills',
      subtitle: 'Topic mastery matrix, diagnostic weaknesses, and strength radar',
      icon: Cpu,
      badge: 'Progress',
      shortcut: 'K',
      action: () => {
        onClose();
        navigate('/skills');
      }
    },
    {
      id: 'action-analytics',
      type: 'action',
      title: 'Analytics',
      subtitle: '365-day practice matrix, weekday rhythm, and cadence telemetry',
      icon: BarChart3,
      badge: 'Insights',
      shortcut: 'A',
      action: () => {
        onClose();
        navigate('/analytics');
      }
    },
    {
      id: 'action-platforms',
      type: 'action',
      title: 'Platforms',
      subtitle: 'Connect & sync LeetCode, Codeforces, GFG, and CodeChef',
      icon: Globe,
      badge: 'Connections',
      shortcut: 'S',
      action: () => {
        onClose();
        navigate('/platforms');
      }
    },
    {
      id: 'action-profile',
      type: 'action',
      title: 'Profile',
      subtitle: 'Developer rank tier, milestone hall of fame, and profile details',
      icon: User,
      badge: 'Account',
      shortcut: 'U',
      action: () => {
        onClose();
        navigate('/profile');
      }
    },
    {
      id: 'action-settings',
      type: 'action',
      title: 'Settings',
      subtitle: 'Data backup, JSON/CSV exports, and security configuration',
      icon: Settings,
      badge: 'Account',
      shortcut: ',',
      action: () => {
        onClose();
        navigate('/settings');
      }
    }
  ], [navigate, onClose, onOpenQuickAdd]);

  // Filter items based on user query
  const filteredActions = useMemo(() => {
    if (!query.trim()) return quickActions;
    const q = query.toLowerCase().trim();
    return quickActions.filter(
      a => a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
    );
  }, [quickActions, query]);

  const filteredProblems = useMemo(() => {
    if (!problems.length) return [];
    if (!query.trim()) {
      return problems.slice(0, 6);
    }
    const q = query.toLowerCase().trim();
    return problems.filter((p) => {
      const matchTitle = p.title?.toLowerCase().includes(q);
      const matchPlatform = p.platform?.toLowerCase().includes(q);
      const matchDiff = p.difficulty?.toLowerCase().includes(q);
      const matchTopics = Array.isArray(p.topics) && p.topics.some(t => t.toLowerCase().includes(q));
      return matchTitle || matchPlatform || matchDiff || matchTopics;
    }).slice(0, 15);
  }, [problems, query]);

  const filteredPatterns = useMemo(() => {
    if (!query.trim() || !patterns.length) return [];
    const q = query.toLowerCase().trim();
    return patterns
      .filter((pat) => {
        if (pat.name.toLowerCase().includes(q)) return true;
        if (pat.category.toLowerCase().includes(q)) return true;
        if (String(pat.patternNumber).padStart(2, '0').includes(q)) return true;
        return pat.problems.some(
          (pr) =>
            pr.title.toLowerCase().includes(q) ||
            String(pr.leetcodeNumber).includes(q)
        );
      })
      .slice(0, 8);
  }, [patterns, query]);

  // Combined selectable items list
  const allSelectableItems = useMemo(() => {
    const items = [];
    filteredActions.forEach(a => items.push({ kind: 'action', data: a }));
    filteredPatterns.forEach(pat => items.push({ kind: 'pattern', data: pat }));
    filteredProblems.forEach(p => items.push({ kind: 'problem', data: p }));
    return items;
  }, [filteredActions, filteredPatterns, filteredProblems]);

  // Reset selected index if results change and selected index is out of bounds
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  // Keyboard navigation inside the palette
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }

    if (allSelectableItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % allSelectableItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + allSelectableItems.length) % allSelectableItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const currentItem = allSelectableItems[selectedIndex];
      if (!currentItem) return;

      if (currentItem.kind === 'action') {
        currentItem.data.action();
      } else if (currentItem.kind === 'pattern') {
        onClose();
        navigate(`/patterns/${currentItem.data.slug}`);
      } else if (currentItem.kind === 'problem') {
        onClose();
        const targetId = currentItem.data.id || currentItem.data._id;
        navigate(`/practice/${targetId}`);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-8 sm:pt-24 px-3 sm:px-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        data-lenis-prevent
        className="relative w-full max-w-2xl rounded-2xl card-chai border border-card-edge-hover bg-card overflow-hidden flex flex-col max-h-[85dvh] transition-all"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* ── Search Input Header ─────────────────────────────────── */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-card-edge bg-transparent">
          <Search className="w-5 h-5 text-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problems, topics, difficulty, or run actions..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-muted hover:text-text hover:bg-surface transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-xs font-mono text-muted bg-surface border border-line rounded-md">
            ESC
          </kbd>
        </div>

        {/* ── Results List ────────────────────────────────────────── */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2 space-y-4 scroll-smooth">
          {isLoading && !problems.length ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted">Scanning problem database...</p>
            </div>
          ) : allSelectableItems.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-surface-2 border border-line flex items-center justify-center mx-auto mb-3 text-muted">
                <Search className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-text">No matching results</p>
              <p className="text-xs text-muted mt-1">Try searching by problem title, topic tag (e.g. "DP", "Graph"), or platform.</p>
            </div>
          ) : (
            <>
              {/* ── Section: Quick Actions ──────────────────────────── */}
              {filteredActions.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-text-secondary">
                    Quick Actions
                  </div>
                  <div className="space-y-1 mt-1">
                    {filteredActions.map((action) => {
                      const itemGlobalIndex = allSelectableItems.findIndex(
                        (i) => i.kind === 'action' && i.data.id === action.id
                      );
                      const isSelected = itemGlobalIndex === selectedIndex;
                      const Icon = action.icon;

                      return (
                        <div
                          key={action.id}
                          data-active={isSelected}
                          onClick={() => action.action()}
                          onMouseEnter={() => setSelectedIndex(itemGlobalIndex)}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-surface-2 border-l-2 border-accent text-text'
                              : 'text-text-secondary hover:bg-surface-2 hover:text-text'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`p-2 rounded-lg border shrink-0 transition-colors ${
                              isSelected
                                ? 'bg-accent/15 border-accent/30 text-accent'
                                : 'bg-surface-2 border-line text-muted'
                            }`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-text flex items-center gap-2">
                                <span>{action.title}</span>
                                <span className="text-xs font-medium px-1.5 py-0.5 rounded bg-surface border border-line text-text-secondary">
                                  {action.badge}
                                </span>
                              </div>
                              <div className="text-xs text-muted truncate mt-0.5">
                                {action.subtitle}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {action.shortcut && (
                              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-xs font-mono text-muted bg-surface border border-line rounded">
                                {action.shortcut}
                              </kbd>
                            )}
                            <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'translate-x-0.5 text-accent' : 'text-muted'}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Section: DSA Patterns ────────────────────────────── */}
              {filteredPatterns.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-text-secondary flex items-center justify-between">
                    <span>DSA Pattern Sheet</span>
                    <span className="text-xs text-muted">{filteredPatterns.length} matches</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {filteredPatterns.map((pat) => {
                      const itemGlobalIndex = allSelectableItems.findIndex(
                        (i) => i.kind === 'pattern' && i.data.slug === pat.slug
                      );
                      const isSelected = itemGlobalIndex === selectedIndex;

                      return (
                        <div
                          key={pat.slug}
                          data-active={isSelected}
                          onClick={() => {
                            onClose();
                            navigate(`/patterns/${pat.slug}`);
                          }}
                          onMouseEnter={() => setSelectedIndex(itemGlobalIndex)}
                          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-surface-2 border-l-2 border-accent text-text'
                              : 'text-text-secondary hover:bg-surface-2 hover:text-text'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-[11px] font-mono font-semibold text-accent bg-accent/10 border border-accent/20 px-1.5 py-0.5 rounded shrink-0">
                              #{String(pat.patternNumber).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-text truncate">{pat.name}</div>
                              <div className="text-[11px] text-muted truncate">
                                {pat.category} · Day {pat.scheduledDay} · {pat.problems.map((p) => `LC ${p.leetcodeNumber}`).join(', ')}
                              </div>
                            </div>
                          </div>
                          <span className="text-[11px] font-mono text-muted shrink-0">
                            {pat.stats.solvedCount}/{pat.stats.totalProblems}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Section: Problems ───────────────────────────────── */}
              {filteredProblems.length > 0 && (
                <div>
                  <div className="px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-text-secondary flex items-center justify-between">
                    <span>{query.trim() ? 'Problem Results' : 'Recent Cataloged Problems'}</span>
                    <span className="text-xs text-muted">{filteredProblems.length} {filteredProblems.length === 1 ? 'item' : 'items'}</span>
                  </div>
                  <div className="space-y-1 mt-1">
                    {filteredProblems.map((prob) => {
                      const probId = prob.id || prob._id;
                      const itemGlobalIndex = allSelectableItems.findIndex(
                        (i) => i.kind === 'problem' && (i.data.id || i.data._id) === probId
                      );
                      const isSelected = itemGlobalIndex === selectedIndex;
                      const diffKey = prob.difficulty?.toLowerCase() || 'medium';
                      const diffCfg = DIFFICULTY_CONFIG[diffKey] || DIFFICULTY_CONFIG.medium;
                      const platCfg = PLATFORMS[prob.platform?.toLowerCase()] || PLATFORMS.other;
                      const latestStatus = prob.latestAttempt?.status?.toLowerCase();

                      return (
                        <div
                          key={probId}
                          data-active={isSelected}
                          onClick={() => {
                            onClose();
                            navigate(`/practice/${probId}`);
                          }}
                          onMouseEnter={() => setSelectedIndex(itemGlobalIndex)}
                          className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-surface-2 border-l-2 border-accent text-text'
                              : 'text-text-secondary hover:bg-surface-2 hover:text-text'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {/* Platform badge */}
                            <div className={`px-2 py-0.5 rounded-full text-xs font-medium shrink-0 border ${platCfg.style}`}>
                              {platCfg.label}
                            </div>

                            {/* Title & tags */}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-text truncate flex items-center gap-2">
                                <span className="truncate">{prob.title}</span>
                                {latestStatus === 'solved' && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" title="Solved" />
                                )}
                                {(latestStatus === 'revisit_needed' || latestStatus === 'revisit') && (
                                  <RotateCcw className="w-3.5 h-3.5 text-medium shrink-0" title="Needs Revisit" />
                                )}
                                {latestStatus === 'struggled' && (
                                  <AlertCircle className="w-3.5 h-3.5 text-danger shrink-0" title="Struggled" />
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 mt-1 overflow-hidden">
                                {Array.isArray(prob.topics) && prob.topics.slice(0, 2).map((t, idx) => (
                                  <span
                                    key={idx}
                                    className="text-xs font-mono text-text-secondary bg-surface px-1.5 py-0.5 rounded border border-line shrink-0"
                                  >
                                    #{t}
                                  </span>
                                ))}
                                {Array.isArray(prob.topics) && prob.topics.length > 2 && (
                                  <span className="text-xs font-mono text-muted">
                                    +{prob.topics.length - 2}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Difficulty pill + Jump arrow */}
                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full border ${diffCfg.text} ${diffCfg.bg}`}>
                              <span>{prob.difficulty}</span>
                            </span>

                            <ArrowRight className={`w-3.5 h-3.5 transition-transform ${isSelected ? 'translate-x-1 text-accent' : 'text-muted'}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Keyboard Hints Footer Ribbon ────────────────────────── */}
        <div className="px-4 py-2.5 border-t border-line bg-surface-2 flex items-center justify-between text-xs text-text-secondary">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line text-text-secondary">↑</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line text-text-secondary">↓</kbd>
              <span>to navigate</span>
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line text-text-secondary">↵</kbd>
              <span>to select</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-text-secondary">
            <span>Tip: Press</span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line text-accent font-semibold">Ctrl</kbd>
            <span>+</span>
            <kbd className="px-1.5 py-0.5 rounded bg-surface border border-line text-accent font-semibold">K</kbd>
            <span>anytime</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
