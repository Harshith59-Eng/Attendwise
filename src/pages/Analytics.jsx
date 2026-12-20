import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { Award, TrendingDown, Target, Percent } from 'lucide-react';
import TargetSelector from '../components/TargetSelector.jsx';
import EmptyState from '../components/EmptyState.jsx';
import StatusBadge, { getStatusAccentColor } from '../components/StatusBadge.jsx';
import { formatPercent } from '../utils/attendance.js';

function shortSubjectLabel(subject) {
  if (subject.code) return subject.code;
  return subject.name.length > 12 ? `${subject.name.slice(0, 11)}…` : subject.name;
}

function CustomTooltip({ active, payload, target }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#0d1527]/95 border border-white/15 px-3.5 py-2.5 shadow-2xl backdrop-blur-md text-xs">
      <p className="font-semibold text-white mb-1">{item.fullName}</p>
      <p className="text-slate-300 tabular-nums">
        Attendance: <strong className="text-white">{formatPercent(item.percentage, 2)}</strong>
      </p>
      <p className="text-slate-400 tabular-nums">
        Attended: <span className="text-emerald-300">{item.attended}</span> / {item.conducted} (Missed:{' '}
        <span className="text-rose-300">{item.missed}</span>)
      </p>
      <p
        className={`mt-1 font-medium ${
          item.meetsTarget ? 'text-emerald-400' : 'text-rose-400'
        }`}
      >
        {item.meetsTarget ? `Above ${target}% target` : `Below ${target}% target`}
      </p>
    </div>
  );
}

function StackedTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#0d1527]/95 border border-white/15 px-3.5 py-2.5 shadow-2xl backdrop-blur-md text-xs">
      <p className="font-semibold text-white mb-1">{item.fullName}</p>
      <p className="text-emerald-300 tabular-nums">Attended: {item.attended}</p>
      <p className="text-rose-300 tabular-nums">Missed: {item.missed}</p>
      <p className="text-slate-300 mt-1 tabular-nums">Total: {item.conducted}</p>
    </div>
  );
}

export default function Analytics({
  summary,
  target,
  onTargetChange,
  onAddSubject,
  onLoadSample,
}) {
  const {
    enrichedSubjects,
    overall,
    counts,
    highestSubject,
    lowestSubject,
    averageSubjectPct,
  } = summary;

  const barData = useMemo(
    () =>
      enrichedSubjects
        .filter((s) => s.conducted > 0)
        .map((s) => ({
          name: shortSubjectLabel(s),
          fullName: s.name,
          percentage: Number(s.metrics.percentage.toFixed(2)),
          attended: s.attended,
          missed: s.metrics.missed,
          conducted: s.conducted,
          meetsTarget: s.metrics.meetsTarget,
          status: s.metrics.status,
        })),
    [enrichedSubjects]
  );

  const pieData = useMemo(() => {
    const safe = enrichedSubjects.filter((s) => s.metrics.status === 'safe').length;
    const onTrack = enrichedSubjects.filter((s) => s.metrics.status === 'on-track').length;
    const borderline = enrichedSubjects.filter((s) => s.metrics.status === 'borderline').length;
    const below = enrichedSubjects.filter(
      (s) => s.metrics.status === 'warning' || s.metrics.status === 'critical'
    ).length;
    const noData = enrichedSubjects.filter((s) => s.metrics.status === 'no-data').length;

    return [
      { name: 'Safe (≥ +5%)', value: safe, color: '#10b981' },
      { name: 'On Track', value: onTrack, color: '#38bdf8' },
      { name: 'On Edge (0 margin)', value: borderline, color: '#f59e0b' },
      { name: 'Below Target', value: below, color: '#f43f5e' },
      { name: 'No Classes', value: noData, color: '#64748b' },
    ].filter((entry) => entry.value > 0);
  }, [enrichedSubjects]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Analytics &amp; Insights
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Visualize subject-wise attendance trends and spot subjects below {target}%.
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
          {/* Stat Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                  Average Subject %
                </p>
                <Percent className="h-4 w-4 text-indigo-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-white tabular-nums">
                {formatPercent(averageSubjectPct)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Weighted overall: {formatPercent(overall.percentage)}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                  Meeting Target
                </p>
                <Target className="h-4 w-4 text-emerald-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-white tabular-nums">
                {counts.meetingTarget} / {counts.withData}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {counts.belowTarget} below {target}% threshold
              </p>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                  Highest Subject
                </p>
                <Award className="h-4 w-4 text-sky-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-emerald-300 tabular-nums">
                {highestSubject ? formatPercent(highestSubject.metrics.percentage) : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400 truncate">
                {highestSubject ? highestSubject.name : 'No active subjects'}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wider text-slate-400 font-medium">
                  Needs Attention
                </p>
                <TrendingDown className="h-4 w-4 text-rose-400" />
              </div>
              <p
                className={`mt-2.5 text-2xl font-bold tabular-nums ${
                  lowestSubject && !lowestSubject.metrics.meetsTarget
                    ? 'text-rose-400'
                    : 'text-white'
                }`}
              >
                {lowestSubject ? formatPercent(lowestSubject.metrics.percentage) : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400 truncate">
                {lowestSubject ? lowestSubject.name : 'No active subjects'}
              </p>
            </div>
          </section>

          {barData.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <p className="text-base font-semibold text-white">No classes recorded yet</p>
              <p className="mt-1 text-sm text-slate-400">
                Record at least one conducted class in any subject to render charts.
              </p>
            </div>
          ) : (
            <>
              {/* Subject Attendance % Bar Chart */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
                <div className="xl:col-span-2 glass-card rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h2 className="text-base font-semibold text-white">
                        Subject-wise Attendance (%)
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Subjects below the dashed {target}% line are highlighted in red/orange.
                      </p>
                    </div>
                  </div>

                  <div className="h-72 sm:h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={barData}
                        margin={{ top: 12, right: 16, left: -12, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: '#94a3b8', fontSize: 12 }}
                          axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: '#94a3b8', fontSize: 12 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}%`}
                        />
                        <Tooltip
                          cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                          content={<CustomTooltip target={target} />}
                        />
                        <ReferenceLine
                          y={target}
                          stroke="#818cf8"
                          strokeWidth={2}
                          strokeDasharray="6 4"
                          label={{
                            value: `${target}% Target`,
                            position: 'insideTopRight',
                            fill: '#c7d2fe',
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        />
                        <Bar dataKey="percentage" radius={[8, 8, 0, 0]} maxBarSize={56}>
                          {barData.map((entry, idx) => (
                            <Cell key={`bar-${idx}`} fill={getStatusAccentColor(entry.status)} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Distribution Donut */}
                <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col">
                  <div>
                    <h2 className="text-base font-semibold text-white">Status Breakdown</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Distribution of subjects relative to {target}%.
                    </p>
                  </div>
                  <div className="h-72 sm:h-80 w-full mt-2 flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="46%"
                          innerRadius={56}
                          outerRadius={88}
                          paddingAngle={3}
                          stroke="rgba(11,17,32,0.8)"
                          strokeWidth={2}
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`slice-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0d1527',
                            border: '1px solid rgba(255,255,255,0.15)',
                            borderRadius: '12px',
                            fontSize: '12px',
                            color: '#f1f5f9',
                          }}
                        />
                        <Legend
                          iconType="circle"
                          wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Attended vs Missed Stacked Bar */}
              <div className="glass-card rounded-2xl p-5 sm:p-6">
                <div className="mb-5">
                  <h2 className="text-base font-semibold text-white">
                    Attended vs. Missed Classes
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Compare total class volume and absences across every active subject.
                  </p>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={barData}
                      margin={{ top: 10, right: 16, left: -12, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                        axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                        content={<StackedTooltip />}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', color: '#cbd5e1' }} />
                      <Bar
                        dataKey="attended"
                        name="Attended"
                        stackId="a"
                        fill="#10b981"
                        radius={[0, 0, 0, 0]}
                        maxBarSize={52}
                      />
                      <Bar
                        dataKey="missed"
                        name="Missed"
                        stackId="a"
                        fill="#f43f5e"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={52}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* Subject Health Breakdown Table */}
          <section className="glass-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10">
              <h2 className="text-base font-semibold text-white">Subject Health Overview</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Subjects sorted from lowest to highest attendance to surface risk immediately.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400 border-b border-white/10">
                    <th className="py-3 px-6 font-semibold">Subject</th>
                    <th className="py-3 px-4 font-semibold text-right">Attendance</th>
                    <th className="py-3 px-4 font-semibold text-right">Gap vs {target}%</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-6 font-semibold">Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {[...enrichedSubjects]
                    .sort((a, b) => (a.metrics.percentage ?? 999) - (b.metrics.percentage ?? 999))
                    .map((s) => {
                      const isBelow = s.conducted > 0 && !s.metrics.meetsTarget;
                      return (
                        <tr
                          key={s.id}
                          className={
                            isBelow
                              ? 'bg-rose-500/[0.06] hover:bg-rose-500/[0.1] transition-colors'
                              : 'hover:bg-white/[0.03] transition-colors'
                          }
                        >
                          <td className="py-3.5 px-6">
                            <div className="flex items-center gap-2.5">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: s.color || '#6366f1' }}
                              />
                              <span className="font-semibold text-white">{s.name}</span>
                              {s.code && <span className="text-xs text-slate-400">{s.code}</span>}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-white tabular-nums">
                            {formatPercent(s.metrics.percentage)}
                          </td>
                          <td
                            className={`py-3.5 px-4 text-right font-medium tabular-nums ${
                              s.conducted === 0
                                ? 'text-slate-400'
                                : s.metrics.meetsTarget
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                            }`}
                          >
                            {s.metrics.percentageDiff === null
                              ? '—'
                              : `${s.metrics.percentageDiff >= 0 ? '+' : ''}${s.metrics.percentageDiff.toFixed(1)}%`}
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge
                              status={s.metrics.status}
                              label={s.metrics.statusLabel}
                              size="xs"
                            />
                          </td>
                          <td className="py-3.5 px-6 text-xs text-slate-300">
                            {s.metrics.summaryText}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
