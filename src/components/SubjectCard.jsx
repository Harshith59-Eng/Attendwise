import React from 'react';
import { Plus, Minus, Pencil, Calculator } from 'lucide-react';
import StatusBadge from './StatusBadge.jsx';
import ProgressBar from './ProgressBar.jsx';
import { formatPercent } from '../utils/attendance.js';

export default function SubjectCard({
  subject,
  target,
  onMarkPresent,
  onMarkAbsent,
  onEdit,
  onOpenCalculator,
}) {
  const { metrics } = subject;

  return (
    <article className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="mt-1 h-3 w-3 rounded-full shrink-0 ring-4 ring-white/5"
            style={{ backgroundColor: subject.color || '#6366f1' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-white truncate" title={subject.name}>
              {subject.name}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
              {subject.code ? `${subject.code} • ` : ''}
              {subject.attended} of {subject.conducted} attended
            </p>
          </div>
        </div>
        <StatusBadge status={metrics.status} label={metrics.statusLabel} size="xs" />
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tracking-tight text-white tabular-nums">
            {formatPercent(metrics.percentage)}
          </span>
          {metrics.percentage !== null && (
            <span
              className={`text-xs font-medium tabular-nums ${
                metrics.meetsTarget ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {metrics.percentageDiff >= 0 ? '+' : ''}
              {metrics.percentageDiff.toFixed(1)}% vs {target}%
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Missed: <strong className="text-slate-200 font-semibold">{metrics.missed}</strong>
        </span>
      </div>

      <div className="mt-3">
        <ProgressBar
          percentage={metrics.percentage}
          target={target}
          status={metrics.status}
          height="h-2.5"
        />
      </div>

      <div
        className={`mt-4 rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
          metrics.status === 'no-data'
            ? 'bg-slate-800/40 border-white/5 text-slate-300'
            : metrics.meetsTarget
              ? metrics.canMiss === 0
                ? 'bg-amber-500/10 border-amber-500/20 text-amber-200'
                : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-200'
        }`}
      >
        {metrics.summaryText}
      </div>

      <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-white/5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onMarkPresent(subject.id)}
            title="Mark 1 class Present"
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/25 border border-emerald-500/25 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Present
          </button>
          <button
            type="button"
            onClick={() => onMarkAbsent(subject.id)}
            title="Mark 1 class Absent"
            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/25 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
            Absent
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenCalculator(subject.id)}
            title="Open in Attendance Calculator"
            aria-label={`Calculate margin for ${subject.name}`}
            className="rounded-lg p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/15 transition cursor-pointer"
          >
            <Calculator className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(subject)}
            title="Edit subject"
            aria-label={`Edit ${subject.name}`}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
