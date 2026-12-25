import React, { useMemo } from 'react';
import {
  OctagonAlert,
  AlertTriangle,
  AlertCircle,
  ShieldCheck,
  Calculator,
  Download,
  RotateCcw,
  ArrowRight,
  Info,
} from 'lucide-react';
import TargetSelector from '../components/TargetSelector.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { formatPercent } from '../utils/attendance.js';

export default function Alerts({
  summary,
  target,
  onTargetChange,
  onOpenCalculator,
  onAddSubject,
  onLoadSample,
  onExport,
  onResetClick,
  isCloudMode = false,
  userEmail = '',
  onSignInClick,
  isFirebaseConfigured = false,
}) {
  const { enrichedSubjects, overall, counts } = summary;

  const grouped = useMemo(() => {
    const critical = [];
    const warning = [];
    const onEdge = [];
    const achieved = [];
    const noData = [];

    for (const s of enrichedSubjects) {
      const status = s.metrics.status;
      if (status === 'critical') critical.push(s);
      else if (status === 'warning') warning.push(s);
      else if (status === 'borderline') onEdge.push(s);
      else if (status === 'safe' || status === 'on-track') achieved.push(s);
      else noData.push(s);
    }

    critical.sort((a, b) => a.metrics.percentage - b.metrics.percentage);
    warning.sort((a, b) => a.metrics.percentage - b.metrics.percentage);
    achieved.sort((a, b) => b.metrics.canMiss - a.metrics.canMiss);

    return { critical, warning, onEdge, achieved, noData };
  }, [enrichedSubjects]);

  const renderAlertCard = (subject, variant) => {
    const { metrics } = subject;
    const styleMap = {
      critical: {
        border: 'border-rose-500/30',
        bg: 'from-rose-500/12 to-navy-900/70',
        iconBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
        Icon: OctagonAlert,
        recommendation: metrics.isUnreachable
          ? `Lower the target below 100% to compute a realistic recovery plan — ${metrics.missed} absence${metrics.missed === 1 ? ' is' : 's are'} already recorded.`
          : `Priority action: attend the next ${metrics.classesNeeded} consecutive class${metrics.classesNeeded === 1 ? '' : 'es'} without absence to climb from ${formatPercent(metrics.percentage)} to ${formatPercent(metrics.projectedAfterRecovery)}.`,
      },
      warning: {
        border: 'border-orange-500/25',
        bg: 'from-orange-500/10 to-navy-900/70',
        iconBg: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
        Icon: AlertTriangle,
        recommendation: `You're slightly below ${target}%. Attending the next ${metrics.classesNeeded} class${metrics.classesNeeded === 1 ? '' : 'es'} in a row restores you to ${formatPercent(metrics.projectedAfterRecovery)}.`,
      },
      borderline: {
        border: 'border-amber-500/25',
        bg: 'from-amber-500/10 to-navy-900/70',
        iconBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        Icon: AlertCircle,
        recommendation: `Right on the threshold! Missing even 1 upcoming class will drop your attendance to ${formatPercent(metrics.projectedIfMissOne)}, below ${target}%.`,
      },
      achieved: {
        border: 'border-emerald-500/25',
        bg: 'from-emerald-500/10 to-navy-900/70',
        iconBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        Icon: ShieldCheck,
        recommendation: `Target achieved with buffer. You can safely miss up to ${metrics.canMiss} upcoming class${metrics.canMiss === 1 ? '' : 'es'} and remain at ${formatPercent(metrics.projectedAfterSafeMisses)}.`,
      },
      'no-data': {
        border: 'border-white/10',
        bg: 'from-slate-800/40 to-navy-900/70',
        iconBg: 'bg-slate-600/25 text-slate-300 border-white/10',
        Icon: Info,
        recommendation: 'Log your first conducted class to activate smart alerts and recovery planning.',
      },
    };

    const config = styleMap[variant];
    const Icon = config.Icon;

    return (
      <article
        key={subject.id}
        className={`rounded-2xl border ${config.border} bg-gradient-to-br ${config.bg} p-5 flex flex-col gap-3.5 transition hover:border-opacity-70`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${config.iconBg}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                {subject.name}
              </h3>
              <p className="text-xs text-slate-400 tabular-nums mt-0.5">
                {subject.code ? `${subject.code} • ` : ''}
                {subject.attended}/{subject.conducted} classes • Current:{' '}
                <strong className="text-white">{formatPercent(metrics.percentage)}</strong>
              </p>
            </div>
          </div>
          <StatusBadge status={metrics.status} label={metrics.statusLabel} size="xs" />
        </div>

        <ProgressBar
          percentage={metrics.percentage}
          target={target}
          status={metrics.status}
          height="h-2"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed flex-1">
            {config.recommendation}
          </p>
          <button
            type="button"
            onClick={() => onOpenCalculator(subject.id)}
            className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap"
          >
            <Calculator className="h-3.5 w-3.5 text-indigo-300" />
            Plan Recovery
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Smart Alerts &amp; Recommendations
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Actionable guidance prioritized by attendance risk relative to your {target}% goal.
          </p>
        </div>

        <TargetSelector target={target} onChange={onTargetChange} />
      </div>

      {enrichedSubjects.length === 0 ? (
        <div className="pt-4">
          <EmptyState onAddSubject={onAddSubject} onLoadSample={onLoadSample} />
        </div>
      ) : (
        <>
          {/* Alert Summary Pills */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="glass-card rounded-2xl p-4 border-l-4 border-l-rose-500">
              <p className="text-xs text-slate-400 font-medium">Critical (&lt; {Math.max(0, target - 10)}%)</p>
              <p className="mt-1 text-2xl font-bold text-rose-300 tabular-nums">
                {grouped.critical.length}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4 border-l-4 border-l-orange-500">
              <p className="text-xs text-slate-400 font-medium">Below Target</p>
              <p className="mt-1 text-2xl font-bold text-orange-300 tabular-nums">
                {grouped.warning.length}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4 border-l-4 border-l-amber-500">
              <p className="text-xs text-slate-400 font-medium">On Edge (0 Buffer)</p>
              <p className="mt-1 text-2xl font-bold text-amber-300 tabular-nums">
                {grouped.onEdge.length}
              </p>
            </div>
            <div className="glass-card rounded-2xl p-4 border-l-4 border-l-emerald-500">
              <p className="text-xs text-slate-400 font-medium">Target Achieved</p>
              <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
                {grouped.achieved.length}
              </p>
            </div>
          </div>

          {/* Overall Standing Banner */}
          <div className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
                Overall Semester Standing
              </p>
              <h2 className="mt-1 text-lg font-bold text-white">
                {overall.status === 'no-data'
                  ? 'No classes conducted yet across subjects'
                  : overall.meetsTarget
                    ? `On Track at ${formatPercent(overall.percentage)} — ${overall.summaryText}`
                    : `Action Needed at ${formatPercent(overall.percentage)} — ${overall.summaryText}`}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Combined record: {overall.attended} attended of {overall.conducted} conducted ({counts.meetingTarget} of {counts.withData} subjects meeting {target}%).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCalculator('overall')}
              className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap"
            >
              <Calculator className="h-3.5 w-3.5" />
              Overall Calculator
            </button>
          </div>

          {/* Critical Section */}
          {grouped.critical.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-rose-300">
                Critical Alerts ({grouped.critical.length})
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {grouped.critical.map((s) => renderAlertCard(s, 'critical'))}
              </div>
            </section>
          )}

          {/* Below Target Warning Section */}
          {grouped.warning.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-orange-300">
                Warnings — Below {target}% ({grouped.warning.length})
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {grouped.warning.map((s) => renderAlertCard(s, 'warning'))}
              </div>
            </section>
          )}

          {/* On Edge Section */}
          {grouped.onEdge.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-300">
                Caution — Zero Safe Margin ({grouped.onEdge.length})
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {grouped.onEdge.map((s) => renderAlertCard(s, 'borderline'))}
              </div>
            </section>
          )}

          {/* Positive / Achieved Section */}
          {grouped.achieved.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-300">
                Target Achieved ({grouped.achieved.length})
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {grouped.achieved.map((s) => renderAlertCard(s, 'achieved'))}
              </div>
            </section>
          )}

          {/* No Data Section */}
          {grouped.noData.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                Pending First Class ({grouped.noData.length})
              </h2>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {grouped.noData.map((s) => renderAlertCard(s, 'no-data'))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Data Persistence Panel */}
      <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            {isCloudMode ? 'Cloud Sync & Backup' : 'Local Data & Backup'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {isCloudMode
              ? `Synced automatically to Cloud Firestore for ${userEmail || 'your account'} across devices.`
              : 'All attendance data is saved automatically in your browser LocalStorage and persists across page refreshes.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!isCloudMode && isFirebaseConfigured && onSignInClick && (
            <button
              type="button"
              onClick={onSignInClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 px-3.5 py-2 text-xs font-semibold text-indigo-100 transition cursor-pointer"
            >
              Sign In to Sync
            </button>
          )}
          <button
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 text-xs font-semibold text-slate-200 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={onResetClick}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/25 px-3.5 py-2 text-xs font-semibold text-rose-300 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Data
          </button>
        </div>
      </section>
    </div>
  );
}
