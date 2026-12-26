import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { fetchDailyTracker, updateDailyTrackerDay } from '../api/patterns';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errorHandler';
import SubNavTabs, { SHEETS_TABS } from '../components/layout/SubNavTabs';
import {
  Check,
  EyeOff,
  Save,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';

const DailyTrackerPage = () => {
  const toast = useToast();

  const [activePhase, setActivePhase] = useState(1);
  const [trackerData, setTrackerData] = useState(null);
  const [selectedDayNum, setSelectedDayNum] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [draft, setDraft] = useState({
    completed: false,
    completedProblems: 0,
    targetProblems: 4,
    revisionCount: 0,
    blindMode: false,
    notes: '',
  });

  const loadTracker = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      setError('');
      const res = await fetchDailyTracker();
      if (res?.success) setTrackerData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load daily tracker.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    document.title = 'Daily Tracker · CodeFolio';
    loadTracker();
  }, [loadTracker]);

  const currentPhaseData = activePhase === 1 ? trackerData?.phase1 : trackerData?.phase2;
  const days = currentPhaseData?.days || [];
  const stats = currentPhaseData?.stats || {};
  const selectedDay = days.find((d) => d.dayNumber === selectedDayNum) || days[0] || null;
  const goldenRules = trackerData?.goldenRules || [];

  useEffect(() => {
    if (selectedDay) {
      setDraft({
        completed: Boolean(selectedDay.completed),
        completedProblems: selectedDay.completedProblems ?? 0,
        targetProblems: selectedDay.targetProblems ?? 4,
        revisionCount: selectedDay.revisionCount ?? 0,
        blindMode: Boolean(selectedDay.blindMode),
        notes: selectedDay.notes || '',
      });
    }
  }, [
    selectedDay?.phase,
    selectedDay?.dayNumber,
    selectedDay?.completed,
    selectedDay?.completedProblems,
    selectedDay?.targetProblems,
    selectedDay?.revisionCount,
    selectedDay?.blindMode,
    selectedDay?.notes,
  ]);

  const handleSaveDay = async (overridePayload) => {
    if (!selectedDay) return;
    setSaving(true);
    try {
      const res = await updateDailyTrackerDay(activePhase, selectedDay.dayNumber, overridePayload || draft);
      if (res?.success) {
        await loadTracker(false);
        window.dispatchEvent(new CustomEvent('pattern-progress-updated'));
        toast.success(`Saved Phase ${activePhase} · Day ${selectedDay.dayNumber}`);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to save tracker day.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleComplete = () => {
    const next = !draft.completed;
    setDraft((p) => ({ ...p, completed: next }));
    handleSaveDay({ ...draft, completed: next });
  };

  const overallPct = Math.round(((stats.totalCompletedDays ?? 0) / 45) * 100);

  return (
    <div className="space-y-9 animate-fade-up">
      {/* Header + Phase Toggle */}
      <div className="space-y-4">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-text leading-tight">
              Daily Tracker
            </h1>
            <p className="text-sm text-text-secondary mt-1">
              Track both 45-day phases — pattern learning and mixed blind practice.
            </p>
          </div>

          <div className="inline-flex items-center p-0.5 rounded-full bg-surface-2 self-start sm:self-auto">
            {[
              { id: 1, label: 'Phase 1 · Patterns' },
              { id: 2, label: 'Phase 2 · Mixed' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActivePhase(tab.id);
                  setSelectedDayNum(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                  activePhase === tab.id ? 'bg-accent text-white' : 'text-text-secondary hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </header>

        <SubNavTabs items={SHEETS_TABS} />
      </div>

      {/* Clean Typographic Summary */}
      <section className="space-y-3 py-5 border-y border-line">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-4">
          <div>
            <p className="text-xs text-text-secondary">Days Completed</p>
            <p className="text-2xl font-semibold text-text tabular-nums mt-1">
              {loading ? '—' : stats.totalCompletedDays ?? 0}
              <span className="text-sm font-normal text-muted ml-1">/ 45</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Current Streak</p>
            <p className="text-2xl font-semibold text-text tabular-nums mt-1">
              {loading ? '—' : stats.currentStreak ?? 0}
              <span className="text-sm font-normal text-text-secondary ml-1">days</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Problems Logged</p>
            <p className="text-2xl font-semibold text-text tabular-nums mt-1">
              {loading ? '—' : stats.totalProblemsCompleted ?? 0}
              <span className="text-sm font-normal text-muted ml-1">/ {stats.totalTargetProblems ?? 180}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-text-secondary">Revisions</p>
            <p className="text-2xl font-semibold text-accent tabular-nums mt-1">
              {loading ? '—' : stats.totalRevisions ?? 0}
            </p>
          </div>
        </div>
        <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
          <div className="h-full bg-accent rounded-full transition-all duration-300" style={{ width: `${overallPct}%` }} />
        </div>
      </section>

      {error && !loading && (
        <div className="py-8 text-center space-y-2">
          <AlertCircle className="w-5 h-5 text-danger mx-auto" />
          <p className="text-sm text-danger">{error}</p>
          <button type="button" onClick={() => loadTracker()} className="btn-secondary text-xs">Retry</button>
        </div>
      )}

      {/* Calendar + Inspector */}
      {!error && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Minimal Habit-Tracker Grid (8 cols) */}
          <section className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <span>
                {activePhase === 1
                  ? 'Days 1–28: 2 patterns/day · Days 29–45: Buffer & revision'
                  : 'Daily target: 3–4 problems from distinct patterns'}
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-accent" /> Done
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-accent/25" /> Partial
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-surface-2 border border-line" /> Pending
                </span>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                {Array.from({ length: 45 }).map((_, i) => (
                  <div key={i} className="aspect-square rounded-lg bg-surface-2 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                {days.map((day) => {
                  const isSelected = selectedDay?.dayNumber === day.dayNumber;
                  const pct = day.dailyCompletionPercentage || 0;
                  const isDone = day.completed;
                  const isPartial = !isDone && pct > 0;

                  let tileCls = 'bg-surface-2 text-text-secondary hover:bg-surface-3';
                  if (isDone) tileCls = 'bg-accent text-white';
                  else if (isPartial) tileCls = 'bg-accent/20 text-accent';

                  return (
                    <button
                      key={day.dayNumber}
                      type="button"
                      onClick={() => setSelectedDayNum(day.dayNumber)}
                      title={`Day ${day.dayNumber} · ${isDone ? 'Completed' : `${pct}%`}`}
                      className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${tileCls} ${
                        isSelected ? 'ring-2 ring-text ring-offset-2 ring-offset-background' : ''
                      }`}
                    >
                      <span className="text-xs font-semibold tabular-nums">{day.dayNumber}</span>
                      {isDone ? (
                        <Check className="w-3 h-3" />
                      ) : activePhase === 1 && day.isBuffer ? (
                        <span className="text-[9px] opacity-75">Buf</span>
                      ) : (
                        <span className="text-[9px] opacity-75 tabular-nums">
                          {day.completedProblems}/{day.targetProblems}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Clean Day Inspector (4 cols) */}
          <aside className="lg:col-span-4 lg:border-l lg:border-line lg:pl-8 space-y-5">
            {selectedDay ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted">
                      Phase {activePhase} · Day {selectedDay.dayNumber}
                    </p>
                    <h3 className="text-base font-semibold text-text mt-0.5">
                      {activePhase === 1
                        ? selectedDay.isBuffer
                          ? 'Buffer & Revision'
                          : 'Pattern Learning'
                        : 'Mixed Practice'}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleQuickToggleComplete}
                    className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      draft.completed ? 'bg-accent text-white' : 'bg-surface-2 text-text hover:bg-surface-3'
                    }`}
                  >
                    {draft.completed ? 'Completed' : 'Mark Done'}
                  </button>
                </div>

                {/* Phase 1 Assigned Patterns */}
                {activePhase === 1 && !selectedDay.isBuffer && (
                  <div className="divide-y divide-line border-y border-line">
                    {selectedDay.assignedPatterns.map((pat) => (
                      <Link
                        key={pat.patternNumber}
                        to={`/patterns/${pat.slug}`}
                        className="flex items-center justify-between gap-2 py-2.5 text-sm hover:text-accent transition-colors"
                      >
                        <span className="truncate">
                          <span className="text-xs font-mono text-muted mr-2">{String(pat.patternNumber).padStart(2, '0')}</span>
                          {pat.name}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-text-secondary tabular-nums shrink-0">
                          {pat.solvedCount}/{pat.totalProblems}
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                {activePhase === 1 && selectedDay.isBuffer && (
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Use buffer days to finish pending problems, revise flagged items, or reinforce weak patterns.
                  </p>
                )}

                {activePhase === 2 && (
                  <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
                    <span className="flex items-center gap-2 text-sm text-text">
                      <EyeOff className="w-4 h-4 text-accent" />
                      <span>Blind-practice mode</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={draft.blindMode}
                      onChange={(e) => setDraft((p) => ({ ...p, blindMode: e.target.checked }))}
                      className="w-4 h-4 accent-[#00B386] cursor-pointer"
                    />
                  </label>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-text-secondary block">Completed</label>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={draft.completedProblems}
                      disabled={activePhase === 1 && !selectedDay.isBuffer}
                      onChange={(e) => setDraft((p) => ({ ...p, completedProblems: Number(e.target.value) || 0 }))}
                      className="input-base h-9 text-sm tabular-nums disabled:opacity-60"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-text-secondary block">Target</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={draft.targetProblems}
                      disabled={activePhase === 1 && !selectedDay.isBuffer}
                      onChange={(e) => setDraft((p) => ({ ...p, targetProblems: Number(e.target.value) || 1 }))}
                      className="input-base h-9 text-sm tabular-nums disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-secondary block">Revision Count</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={draft.revisionCount}
                    onChange={(e) => setDraft((p) => ({ ...p, revisionCount: Number(e.target.value) || 0 }))}
                    className="input-base h-9 text-sm tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-text-secondary block">Notes</label>
                  <textarea
                    rows={3}
                    value={draft.notes}
                    onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Quick takeaway for this day…"
                    className="input-base text-sm resize-y"
                  />
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveDay()}
                  className="btn-primary w-full text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving…' : 'Save Day'}</span>
                </button>
              </>
            ) : null}
          </aside>
        </div>
      )}

      {/* Golden Rules */}
      <section className="pt-6 border-t border-line space-y-4">
        <h2 className="text-lg font-semibold text-text">Golden Rules</h2>
        <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {goldenRules.map((rule) => (
            <li key={rule.number} className="space-y-1">
              <span className="text-xs font-medium text-accent tabular-nums">0{rule.number}</span>
              <p className="text-sm font-medium text-text leading-snug">{rule.title}</p>
              <p className="text-xs text-text-secondary leading-relaxed">{rule.detail}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};

export default DailyTrackerPage;
