import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator as CalculatorIcon,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  BookOpen,
  SlidersHorizontal,
  Info,
  RotateCcw,
} from 'lucide-react';
import TargetSelector from '../components/TargetSelector.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import {
  PRESET_TARGETS,
  calculateAttendanceMetrics,
  formatPercent,
  simulateAttendance,
  validateCalculatorInput,
} from '../utils/attendance.js';

export default function Calculator({
  summary,
  target,
  onTargetChange,
  initialSelection = 'overall',
}) {
  const { enrichedSubjects, overall } = summary;
  const [mode, setMode] = useState('subject'); // 'subject' | 'custom'
  const [selectedSource, setSelectedSource] = useState(initialSelection || 'overall');
  const [customConducted, setCustomConducted] = useState('40');
  const [customAttended, setCustomAttended] = useState('28');
  const [simAttend, setSimAttend] = useState(0);
  const [simMiss, setSimMiss] = useState(0);

  useEffect(() => {
    if (initialSelection === 'overall') {
      setMode('subject');
      setSelectedSource('overall');
    } else if (initialSelection && enrichedSubjects.some((s) => s.id === initialSelection)) {
      setMode('subject');
      setSelectedSource(initialSelection);
    }
  }, [initialSelection, enrichedSubjects]);

  // If the selected subject was deleted, fallback gracefully
  useEffect(() => {
    if (selectedSource !== 'overall' && !enrichedSubjects.some((s) => s.id === selectedSource)) {
      setSelectedSource('overall');
    }
  }, [enrichedSubjects, selectedSource]);

  const activeData = useMemo(() => {
    if (mode === 'custom') {
      const validation = validateCalculatorInput({
        conducted: customConducted,
        attended: customAttended,
        target,
      });
      if (!validation.valid) {
        return {
          valid: false,
          errors: validation.errors,
          label: 'Custom Scenario',
          attended: 0,
          conducted: 0,
          metrics: null,
        };
      }
      const attendedNum = Number(customAttended);
      const conductedNum = Number(customConducted);
      return {
        valid: true,
        errors: {},
        label: 'Custom Scenario',
        attended: attendedNum,
        conducted: conductedNum,
        metrics: calculateAttendanceMetrics(attendedNum, conductedNum, target),
      };
    }

    if (selectedSource === 'overall') {
      return {
        valid: true,
        errors: {},
        label: 'Overall Attendance (All Subjects)',
        attended: overall.attended,
        conducted: overall.conducted,
        metrics: calculateAttendanceMetrics(overall.attended, overall.conducted, target),
      };
    }

    const subj = enrichedSubjects.find((s) => s.id === selectedSource);
    if (!subj) {
      return {
        valid: true,
        errors: {},
        label: 'Overall Attendance (All Subjects)',
        attended: overall.attended,
        conducted: overall.conducted,
        metrics: calculateAttendanceMetrics(overall.attended, overall.conducted, target),
      };
    }

    return {
      valid: true,
      errors: {},
      label: subj.code ? `${subj.name} (${subj.code})` : subj.name,
      attended: subj.attended,
      conducted: subj.conducted,
      metrics: calculateAttendanceMetrics(subj.attended, subj.conducted, target),
    };
  }, [mode, customConducted, customAttended, selectedSource, enrichedSubjects, overall, target]);

  const comparisonTargets = useMemo(() => {
    const list = [...PRESET_TARGETS];
    if (!list.includes(Number(target))) {
      list.push(Number(target));
    }
    return list.sort((a, b) => a - b);
  }, [target]);

  const simulatedMetrics = useMemo(() => {
    if (!activeData.valid) return null;
    return simulateAttendance(
      activeData.attended,
      activeData.conducted,
      simAttend,
      simMiss,
      target
    );
  }, [activeData, simAttend, simMiss, target]);

  const metrics = activeData.metrics;

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Attendance Margin Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Calculate safe misses, consecutive classes needed, and run what-if scenarios.
          </p>
        </div>

        <TargetSelector target={target} onChange={onTargetChange} />
      </div>

      {/* Mode Switch + Input Panel */}
      <div className="glass-card rounded-2xl p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-navy-950/90 p-1 border border-white/10">
            <button
              type="button"
              onClick={() => setMode('subject')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                mode === 'subject'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              From My Subjects
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                mode === 'custom'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Custom Numbers
            </button>
          </div>

          <span className="text-xs text-slate-400">
            Selected target: <strong className="text-indigo-300 font-semibold">{target}%</strong>
          </span>
        </div>

        {mode === 'subject' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label htmlFor="calc-subject-select" className="block text-xs font-medium text-slate-300 mb-1.5">
                Choose Subject or Overall Total
              </label>
              <select
                id="calc-subject-select"
                value={selectedSource}
                onChange={(e) => {
                  setSelectedSource(e.target.value);
                  setSimAttend(0);
                  setSimMiss(0);
                }}
                className="w-full rounded-xl bg-navy-950/80 border border-white/10 px-4 py-2.5 text-sm text-white outline-none focus:border-indigo-400 transition cursor-pointer"
              >
                <option value="overall">
                  Overall Attendance ({overall.attended}/{overall.conducted})
                </option>
                {enrichedSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.code ? `(${s.code})` : ''} — {s.attended}/{s.conducted}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-navy-950/70 border border-white/10 px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="text-slate-400">Recorded</span>
              <span className="font-semibold text-white tabular-nums">
                {activeData.attended} / {activeData.conducted} classes
              </span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="custom-conducted" className="block text-xs font-medium text-slate-300 mb-1.5">
                Total Classes Conducted
              </label>
              <input
                id="custom-conducted"
                type="number"
                min="0"
                step="1"
                value={customConducted}
                onChange={(e) => {
                  setCustomConducted(e.target.value);
                  setSimAttend(0);
                  setSimMiss(0);
                }}
                className={`w-full rounded-xl bg-navy-950/80 border px-4 py-2.5 text-sm text-white outline-none transition ${
                  activeData.errors.conducted
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {activeData.errors.conducted && (
                <p className="mt-1.5 text-xs text-rose-400">{activeData.errors.conducted}</p>
              )}
            </div>

            <div>
              <label htmlFor="custom-attended" className="block text-xs font-medium text-slate-300 mb-1.5">
                Classes Attended
              </label>
              <input
                id="custom-attended"
                type="number"
                min="0"
                step="1"
                value={customAttended}
                onChange={(e) => {
                  setCustomAttended(e.target.value);
                  setSimAttend(0);
                  setSimMiss(0);
                }}
                className={`w-full rounded-xl bg-navy-950/80 border px-4 py-2.5 text-sm text-white outline-none transition ${
                  activeData.errors.attended
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {activeData.errors.attended && (
                <p className="mt-1.5 text-xs text-rose-400">{activeData.errors.attended}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Main Result & Explanation */}
      {activeData.valid && metrics ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
            {/* Hero Result Card */}
            <div className="xl:col-span-2 glass-card rounded-2xl p-6 flex flex-col justify-between">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-indigo-300">
                    {activeData.label}
                  </p>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="text-5xl font-extrabold tracking-tight text-white tabular-nums">
                      {formatPercent(metrics.percentage, 2)}
                    </span>
                    {metrics.percentage !== null && (
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          metrics.meetsTarget ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {metrics.percentageDiff >= 0 ? '+' : ''}
                        {metrics.percentageDiff.toFixed(2)}% vs {target}%
                      </span>
                    )}
                  </div>
                </div>
                <StatusBadge status={metrics.status} label={metrics.statusLabel} />
              </div>

              <div className="mt-5">
                <ProgressBar
                  percentage={metrics.percentage}
                  target={target}
                  status={metrics.status}
                  height="h-3.5"
                  showLabels
                />
              </div>

              {/* Action Highlight */}
              <div
                className={`mt-6 rounded-2xl p-5 border flex flex-col sm:flex-row sm:items-center gap-4 ${
                  metrics.status === 'no-data'
                    ? 'bg-slate-800/40 border-white/10'
                    : metrics.meetsTarget
                      ? metrics.canMiss === 0
                        ? 'bg-amber-500/10 border-amber-500/25'
                        : 'bg-emerald-500/10 border-emerald-500/25'
                      : 'bg-rose-500/10 border-rose-500/25'
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    metrics.status === 'no-data'
                      ? 'bg-slate-700/60 text-slate-300'
                      : metrics.meetsTarget
                        ? metrics.canMiss === 0
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {metrics.meetsTarget ? (
                    <ShieldCheck className="h-6 w-6" />
                  ) : metrics.status === 'no-data' ? (
                    <CalculatorIcon className="h-6 w-6" />
                  ) : (
                    <AlertTriangle className="h-6 w-6" />
                  )}
                </div>

                <div className="flex-1">
                  <p className="text-lg font-bold text-white">
                    {metrics.status === 'no-data'
                      ? 'Ready to track your first class'
                      : metrics.isUnreachable
                        ? '100% target cannot be recovered'
                        : metrics.meetsTarget
                          ? metrics.canMiss > 0
                            ? `You can safely miss ${metrics.canMiss} more class${metrics.canMiss === 1 ? '' : 'es'}`
                            : 'Zero safe bunk margin — attend the next class'
                          : `Attend the next ${metrics.classesNeeded} consecutive class${metrics.classesNeeded === 1 ? '' : 'es'}`}
                  </p>
                  <p className="mt-1 text-xs sm:text-sm text-slate-300">
                    {metrics.status === 'no-data'
                      ? 'Add at least 1 conducted class to compute your attendance margin.'
                      : metrics.isUnreachable
                        ? `With ${metrics.missed} missed class${metrics.missed === 1 ? '' : 'es'}, lowering your target below 100% gives an achievable goal.`
                        : metrics.meetsTarget
                          ? `If you miss the next 1 class, your attendance becomes ${formatPercent(metrics.projectedIfMissOne, 2)}.`
                          : `Attending ${metrics.classesNeeded} straight class${metrics.classesNeeded === 1 ? '' : 'es'} brings you to ${metrics.attended + metrics.classesNeeded}/${metrics.conducted + metrics.classesNeeded} (${formatPercent(metrics.projectedAfterRecovery, 2)}).`}
                  </p>
                </div>
              </div>
            </div>

            {/* Step-by-Step Math Explanation */}
            <div className="glass-card rounded-2xl p-6 flex flex-col">
              <div className="flex items-center gap-2 text-indigo-300">
                <Info className="h-4 w-4" />
                <h2 className="text-sm font-semibold uppercase tracking-wider">
                  How It&apos;s Calculated
                </h2>
              </div>

              <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300 flex-1">
                <div className="rounded-xl bg-navy-950/75 border border-white/10 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Current Formula
                  </p>
                  <p className="mt-1.5 font-mono text-indigo-200">
                    {metrics.conducted > 0
                      ? `(${metrics.attended} / ${metrics.conducted}) × 100 = ${metrics.percentage.toFixed(2)}%`
                      : 'Conducted = 0 (percentage undefined)'}
                  </p>
                </div>

                <div className="rounded-xl bg-navy-950/75 border border-white/10 p-3.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    {metrics.formulaType === 'margin'
                      ? 'Safe Miss Formula'
                      : metrics.formulaType === 'recovery'
                        ? 'Recovery Formula'
                        : 'Note'}
                  </p>
                  <p className="mt-1.5 text-slate-200">{metrics.formulaExplanation}</p>
                </div>

                {metrics.conducted > 0 && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                      <p className="text-[11px] text-slate-400">If you attend +1</p>
                      <p className="mt-1 text-base font-bold text-emerald-300 tabular-nums">
                        {formatPercent(metrics.projectedIfAttendOne, 2)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/[0.03] border border-white/5 p-3">
                      <p className="text-[11px] text-slate-400">If you miss +1</p>
                      <p className="mt-1 text-base font-bold text-rose-300 tabular-nums">
                        {formatPercent(metrics.projectedIfMissOne, 2)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive What-If Simulator */}
          <section className="glass-card rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-300">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-white">What-If Simulator</h2>
                  <p className="text-xs text-slate-400">
                    Test how attending or skipping upcoming classes changes your attendance.
                  </p>
                </div>
              </div>

              {(simAttend > 0 || simMiss > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSimAttend(0);
                    setSimMiss(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Simulator
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="sim-attend" className="font-medium text-emerald-300">
                      Upcoming Classes You Attend
                    </label>
                    <span className="font-bold text-white tabular-nums">+{simAttend}</span>
                  </div>
                  <input
                    id="sim-attend"
                    type="range"
                    min="0"
                    max="40"
                    value={simAttend}
                    onChange={(e) => setSimAttend(Number(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <label htmlFor="sim-miss" className="font-medium text-rose-300">
                      Upcoming Classes You Miss
                    </label>
                    <span className="font-bold text-white tabular-nums">+{simMiss}</span>
                  </div>
                  <input
                    id="sim-miss"
                    type="range"
                    min="0"
                    max="40"
                    value={simMiss}
                    onChange={(e) => setSimMiss(Number(e.target.value))}
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>
              </div>

              {simulatedMetrics && (
                <div className="rounded-2xl bg-navy-950/75 border border-white/10 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                        Projected Attendance
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                        {simulatedMetrics.attended} / {simulatedMetrics.conducted} classes
                      </p>
                    </div>
                    <StatusBadge
                      status={simulatedMetrics.status}
                      label={simulatedMetrics.statusLabel}
                      size="xs"
                    />
                  </div>

                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-white tabular-nums">
                      {formatPercent(simulatedMetrics.percentage, 2)}
                    </span>
                    {metrics.percentage !== null && simulatedMetrics.percentage !== null && (
                      <span
                        className={`text-xs font-semibold tabular-nums ${
                          simulatedMetrics.percentage >= metrics.percentage
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {simulatedMetrics.percentage - metrics.percentage >= 0 ? '+' : ''}
                        {(simulatedMetrics.percentage - metrics.percentage).toFixed(2)}% change
                      </span>
                    )}
                  </div>

                  <ProgressBar
                    percentage={simulatedMetrics.percentage}
                    target={target}
                    status={simulatedMetrics.status}
                    height="h-2.5"
                  />

                  <p className="text-xs text-slate-300">{simulatedMetrics.summaryText}</p>
                </div>
              )}
            </div>
          </section>

          {/* Target Comparison Table */}
          <section className="glass-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h2 className="text-base font-semibold text-white">Target Threshold Comparison</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Compare how {activeData.label} performs across common attendance requirements.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400 border-b border-white/10">
                    <th className="py-3 px-6 font-semibold">Target</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Gap vs Target</th>
                    <th className="py-3 px-6 font-semibold">Action / Safe Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {comparisonTargets.map((t) => {
                    const row = calculateAttendanceMetrics(
                      activeData.attended,
                      activeData.conducted,
                      t
                    );
                    const isSelected = Number(t) === Number(target);
                    return (
                      <tr
                        key={t}
                        className={`transition-colors ${
                          isSelected ? 'bg-indigo-500/10' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3.5 px-6 font-bold text-white tabular-nums">
                          {t}%
                          {isSelected && (
                            <span className="ml-2 rounded-md bg-indigo-500/25 border border-indigo-400/30 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={row.status} label={row.statusLabel} size="xs" />
                        </td>
                        <td
                          className={`py-3.5 px-4 font-medium tabular-nums ${
                            row.status === 'no-data'
                              ? 'text-slate-400'
                              : row.meetsTarget
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {row.percentageDiff === null
                            ? '—'
                            : `${row.percentageDiff >= 0 ? '+' : ''}${row.percentageDiff.toFixed(1)}%`}
                        </td>
                        <td className="py-3.5 px-6 text-xs text-slate-200">{row.summaryText}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <div className="glass-card rounded-2xl p-8 text-center">
          <p className="text-base font-semibold text-rose-300">Please fix the input errors above</p>
          <p className="mt-1 text-sm text-slate-400">
            Class counts must be non-negative whole numbers, and attended classes cannot exceed total classes conducted.
          </p>
        </div>
      )}
    </div>
  );
}
