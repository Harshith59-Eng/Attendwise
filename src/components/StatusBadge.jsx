import React from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  OctagonAlert,
  MinusCircle,
} from 'lucide-react';

const STATUS_STYLES = {
  safe: {
    classes: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
    dot: 'bg-emerald-400',
    Icon: ShieldCheck,
  },
  'on-track': {
    classes: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
    dot: 'bg-sky-400',
    Icon: CheckCircle2,
  },
  borderline: {
    classes: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
    dot: 'bg-amber-400',
    Icon: AlertCircle,
  },
  warning: {
    classes: 'bg-orange-500/12 text-orange-300 border-orange-500/25',
    dot: 'bg-orange-400',
    Icon: AlertTriangle,
  },
  critical: {
    classes: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dot: 'bg-rose-400',
    Icon: OctagonAlert,
  },
  'no-data': {
    classes: 'bg-slate-500/15 text-slate-300 border-slate-500/25',
    dot: 'bg-slate-400',
    Icon: MinusCircle,
  },
};

export function getStatusAccentColor(status) {
  switch (status) {
    case 'safe':
      return '#10b981';
    case 'on-track':
      return '#38bdf8';
    case 'borderline':
      return '#f59e0b';
    case 'warning':
      return '#fb923c';
    case 'critical':
      return '#f43f5e';
    default:
      return '#64748b';
  }
}

export default function StatusBadge({ status, label, size = 'sm' }) {
  const config = STATUS_STYLES[status] || STATUS_STYLES['no-data'];
  const Icon = config.Icon;
  const sizeClasses = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${sizeClasses} ${config.classes}`}
    >
      <Icon className={size === 'xs' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
      <span>{label}</span>
    </span>
  );
}
