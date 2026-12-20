import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Minus,
  Calculator,
  ArrowUpDown,
} from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import EmptyState from '../components/EmptyState.jsx';
import TargetSelector from '../components/TargetSelector.jsx';
import { formatPercent } from '../utils/attendance.js';

export default function Subjects({
  summary,
  target,
  onTargetChange,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onMarkPresent,
  onMarkAbsent,
  onOpenCalculator,
  onLoadSample,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name-asc');

  const { enrichedSubjects, counts } = summary;

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = enrichedSubjects.filter((s) => {
      const matchesQuery =
        !query ||
        s.name.toLowerCase().includes(query) ||
        (s.code && s.code.toLowerCase().includes(query));

      if (!matchesQuery) return false;
      if (statusFilter === 'all') return true;
      if (statusFilter === 'safe') return s.conducted > 0 && s.metrics.meetsTarget;
      if (statusFilter === 'below') return s.conducted > 0 && !s.metrics.meetsTarget;
      if (statusFilter === 'no-data') return s.conducted === 0;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'pct-asc':
          return (a.metrics.percentage ?? -1) - (b.metrics.percentage ?? -1);
        case 'pct-desc':
          return (b.metrics.percentage ?? -1) - (a.metrics.percentage ?? -1);
        case 'total-desc':
          return b.conducted - a.conducted;
        case 'name-desc':
          return b.name.localeCompare(a.name);
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name);
      }
    });
  }, [enrichedSubjects, search, statusFilter, sortBy]);

  const filterChips = [
    { id: 'all', label: `All (${counts.total})` },
    { id: 'safe', label: `On Target (${counts.meetingTarget})` },
    { id: 'below', label: `Below Target (${counts.belowTarget})` },
    { id: 'no-data', label: `No Data (${counts.noData})` },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Subject Management
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Add, edit, delete, or quickly update conducted and attended class counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <TargetSelector target={target} onChange={onTargetChange} compact />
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
          {/* Filter Toolbar */}
          <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by subject name or code..."
                  aria-label="Search subjects"
                  className="w-full rounded-xl bg-navy-950/80 border border-white/10 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-400 transition"
                />
              </div>

              <div className="relative inline-flex items-center">
                <ArrowUpDown className="absolute left-3 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort subjects"
                  className="w-full sm:w-auto rounded-xl bg-navy-950/80 border border-white/10 pl-9 pr-8 py-2 text-xs sm:text-sm text-slate-200 outline-none focus:border-indigo-400 transition cursor-pointer"
                >
                  <option value="name-asc">Name (A → Z)</option>
                  <option value="name-desc">Name (Z → A)</option>
                  <option value="pct-asc">Attendance (Low → High)</option>
                  <option value="pct-desc">Attendance (High → Low)</option>
                  <option value="total-desc">Most Classes Conducted</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterChips.map((chip) => {
                const active = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredSubjects.length === 0 ? (
            <div className="glass-card rounded-2xl p-10 text-center">
              <p className="text-base font-semibold text-white">No matching subjects found</p>
              <p className="mt-1 text-sm text-slate-400">
                Try clearing your search term or switching the status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                className="mt-4 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 bg-navy-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="py-3.5 px-5 font-semibold">Subject</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Attended</th>
                        <th className="py-3.5 px-4 font-semibold text-right">Total</th>
                        <th className="py-3.5 px-4 font-semibold w-44">Progress</th>
                        <th className="py-3.5 px-4 font-semibold">Status</th>
                        <th className="py-3.5 px-4 font-semibold">Margin / Needed</th>
                        <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-sm">
                      {filteredSubjects.map((subject) => {
                        const { metrics } = subject;
                        return (
                          <tr
                            key={subject.id}
                            className="hover:bg-white/[0.03] transition-colors"
                          >
                            <td className="py-4 px-5">
                              <div className="flex items-center gap-3 min-w-[180px]">
                                <span
                                  className="h-3 w-3 rounded-full shrink-0"
                                  style={{ backgroundColor: subject.color || '#6366f1' }}
                                />
                                <div>
                                  <p className="font-semibold text-white">{subject.name}</p>
                                  {subject.code && (
                                    <p className="text-xs text-slate-400">{subject.code}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4 text-right font-semibold text-emerald-300 tabular-nums">
                              {subject.attended}
                            </td>
                            <td className="py-4 px-4 text-right font-medium text-slate-200 tabular-nums">
                              {subject.conducted}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-12 text-xs font-bold text-white tabular-nums">
                                  {formatPercent(metrics.percentage)}
                                </span>
                                <div className="flex-1 min-w-[80px]">
                                  <ProgressBar
                                    percentage={metrics.percentage}
                                    target={target}
                                    status={metrics.status}
                                    height="h-2"
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <StatusBadge status={metrics.status} label={metrics.statusLabel} size="xs" />
                            </td>
                            <td className="py-4 px-4 text-xs text-slate-300 max-w-[190px]">
                              {metrics.summaryText}
                            </td>
                            <td className="py-4 px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onMarkPresent(subject.id)}
                                  title="+1 Present"
                                  className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/25 border border-emerald-500/25 px-2 py-1 text-[11px] font-semibold text-emerald-300 transition cursor-pointer"
                                >
                                  <Plus className="h-3 w-3" />P
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onMarkAbsent(subject.id)}
                                  title="+1 Absent"
                                  className="inline-flex items-center gap-0.5 rounded-lg bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/25 px-2 py-1 text-[11px] font-semibold text-rose-300 transition cursor-pointer"
                                >
                                  <Minus className="h-3 w-3" />A
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenCalculator(subject.id)}
                                  title="Open in Calculator"
                                  aria-label={`Calculate ${subject.name}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/15 transition cursor-pointer"
                                >
                                  <Calculator className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditSubject(subject)}
                                  title="Edit subject"
                                  aria-label={`Edit ${subject.name}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteSubject(subject)}
                                  title="Delete subject"
                                  aria-label={`Delete ${subject.name}`}
                                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {filteredSubjects.map((subject) => {
                  const { metrics } = subject;
                  return (
                    <article key={subject.id} className="glass-card rounded-2xl p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: subject.color || '#6366f1' }}
                          />
                          <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-white truncate">
                              {subject.name}
                            </h3>
                            <p className="text-xs text-slate-400 tabular-nums">
                              {subject.code ? `${subject.code} • ` : ''}
                              {subject.attended}/{subject.conducted} attended
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={metrics.status} label={metrics.statusLabel} size="xs" />
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-white tabular-nums w-14">
                          {formatPercent(metrics.percentage)}
                        </span>
                        <div className="flex-1">
                          <ProgressBar
                            percentage={metrics.percentage}
                            target={target}
                            status={metrics.status}
                            height="h-2"
                          />
                        </div>
                      </div>

                      <p className="text-xs text-slate-300">{metrics.summaryText}</p>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onMarkPresent(subject.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" /> Present
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkAbsent(subject.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 border border-rose-500/25 px-2.5 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" /> Absent
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenCalculator(subject.id)}
                            aria-label={`Calculate ${subject.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/15 cursor-pointer"
                          >
                            <Calculator className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditSubject(subject)}
                            aria-label={`Edit ${subject.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSubject(subject)}
                            aria-label={`Delete ${subject.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
