import React from 'react';
import {
  Plus,
  BookOpenCheck,
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Calculator,
  CalendarDays,
} from 'lucide-react';
import TargetSelector from '../components/TargetSelector.jsx';
import SubjectCard from '../components/SubjectCard.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatPercent } from '../utils/attendance.js';

export default function Dashboard({
  summary,
  target,
  onTargetChange,
  onAddSubject,
  onEditSubject,
  onMarkPresent,
  onMarkAbsent,
  onOpenCalculator,
  onNavigate,
  onLoadSample,
}) {
  const { overall, enrichedSubjects, counts } = summary;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Attendance Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor your classes, safe bunk margins, and target progress in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <TargetSelector target={target} onChange={onTargetChange} />
          <button
            type="button"
            onClick={onAddSubject}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 hover:from-indigo-500 hover:to-blue-500 transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </div>
      </div>

      {enrichedSubjects.length === 0 ? (
        <div className="pt-4">
          <EmptyState onAddSubject={onAddSubject} onLoadSample={onLoadSample} />
        </div>
      ) : (
        <>
          {/* Smart Alert Banner */}
          {counts.belowTarget > 0 ? (
            <div className="rounded-2xl border border-rose-500/25 bg-gradient-to-r from-rose-500/12 via-orange-500/10 to-navy-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-500/30 text-rose-300">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-rose-100">
                    {counts.belowTarget} subject{counts.belowTarget === 1 ? ' is' : 's are'} below your {target}% target
                  </p>
                  <p className="text-xs text-rose-200/80 mt-0.5">
                    Review consecutive classes needed to get back on track before exams.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('alerts')}
                className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/30 px-3.5 py-2 text-xs font-semibold text-rose-100 transition cursor-pointer whitespace-nowrap"
              >
                View Smart Alerts
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : counts.withData > 0 ? (
            <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/12 via-teal-500/8 to-navy-900/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-emerald-100">
                    All tracked subjects meet your {target}% attendance target
                  </p>
                  <p className="text-xs text-emerald-200/80 mt-0.5">
                    Great consistency! Check individual cards to see your safe miss margin.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 px-3.5 py-2 text-xs font-semibold text-emerald-100 transition cursor-pointer whitespace-nowrap"
              >
                View Analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          {/* KPI Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4" aria-label="Attendance summary metrics">
            {/* Total Classes */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Total Classes
                </p>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-300">
                  <CalendarDays className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {overall.conducted}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                Across {counts.total} subject{counts.total === 1 ? '' : 's'} ({overall.missed} missed)
              </p>
            </div>

            {/* Attended Classes */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Classes Attended
                </p>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {overall.attended}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                {counts.meetingTarget} of {counts.withData} active subject{counts.withData === 1 ? '' : 's'} on target
              </p>
            </div>

            {/* Overall Attendance */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Overall Attendance
                </p>
                <StatusBadge status={overall.status} label={overall.statusLabel} size="xs" />
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <p className="text-3xl font-bold text-white tabular-nums">
                  {formatPercent(overall.percentage)}
                </p>
                {overall.percentage !== null && (
                  <span
                    className={`text-xs font-medium tabular-nums ${
                      overall.meetsTarget ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {overall.percentageDiff >= 0 ? '+' : ''}
                    {overall.percentageDiff.toFixed(1)}%
                  </span>
                )}
              </div>
              <div className="mt-2.5">
                <ProgressBar
                  percentage={overall.percentage}
                  target={target}
                  status={overall.status}
                  height="h-2"
                />
              </div>
            </div>

            {/* Margin / Recovery */}
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {overall.status === 'no-data'
                    ? 'Attendance Margin'
                    : overall.meetsTarget
                      ? 'Safe Miss Margin'
                      : 'Classes to Recover'}
                </p>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
                    overall.status === 'no-data'
                      ? 'bg-slate-500/15 border-slate-500/25 text-slate-300'
                      : overall.meetsTarget
                        ? 'bg-violet-500/15 border-violet-500/25 text-violet-300'
                        : 'bg-rose-500/15 border-rose-500/25 text-rose-300'
                  }`}
                >
                  {overall.meetsTarget ? (
                    <TrendingUp className="h-4 w-4" />
                  ) : (
                    <BookOpenCheck className="h-4 w-4" />
                  )}
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-white tabular-nums">
                {overall.status === 'no-data'
                  ? '—'
                  : overall.isUnreachable
                    ? 'N/A'
                    : overall.meetsTarget
                      ? overall.canMiss
                      : overall.classesNeeded}
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                {overall.status === 'no-data'
                  ? 'Record classes to unlock margin'
                  : overall.isUnreachable
                    ? '100% unreachable after a miss'
                    : overall.meetsTarget
                      ? `Safe to miss without falling below ${target}%`
                      : `Consecutive attends needed for ${target}%`}
              </p>
            </div>
          </section>

          {/* Subjects Grid */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-white">Your Subjects</h2>
                <p className="text-xs text-slate-400">
                  White marker on each bar indicates your {target}% attendance target.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenCalculator('overall')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
                >
                  <Calculator className="h-3.5 w-3.5 text-indigo-300" />
                  Open Calculator
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('subjects')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
                >
                  Manage All
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
              {enrichedSubjects.map((subject) => (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  target={target}
                  onMarkPresent={onMarkPresent}
                  onMarkAbsent={onMarkAbsent}
                  onEdit={onEditSubject}
                  onOpenCalculator={onOpenCalculator}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
