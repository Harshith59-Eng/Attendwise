import React from 'react';

function getBarGradient(status) {
  switch (status) {
    case 'safe':
      return 'from-emerald-500 to-teal-400';
    case 'on-track':
      return 'from-blue-500 to-cyan-400';
    case 'borderline':
      return 'from-amber-500 to-yellow-400';
    case 'warning':
      return 'from-orange-500 to-amber-400';
    case 'critical':
      return 'from-rose-600 to-pink-500';
    default:
      return 'from-slate-600 to-slate-500';
  }
}

export default function ProgressBar({
  percentage,
  target = 75,
  status = 'no-data',
  height = 'h-2.5',
  showTargetMarker = true,
  showLabels = false,
}) {
  const clampedValue =
    percentage === null || percentage === undefined || !Number.isFinite(percentage)
      ? 0
      : Math.max(0, Math.min(100, percentage));
  const clampedTarget = Math.max(1, Math.min(100, Number(target) || 75));

  return (
    <div className="w-full">
      <div className={`relative w-full ${height} rounded-full bg-slate-800/90 ring-1 ring-inset ring-white/5 overflow-visible`}>
        <div
          className={`h-full rounded-full bg-gradient-to-r ${getBarGradient(status)} transition-all duration-500 ease-out`}
          style={{ width: `${clampedValue}%` }}
        />
        {showTargetMarker && (
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-10 pointer-events-none"
            style={{ left: `${clampedTarget}%` }}
            title={`Target: ${clampedTarget}%`}
          >
            <div className="w-0.5 h-4 rounded-full bg-white/85 shadow-[0_0_6px_rgba(255,255,255,0.65)]" />
          </div>
        )}
      </div>
      {showLabels && (
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>0%</span>
          <span className="text-indigo-300 font-medium">Target {clampedTarget}%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
}
