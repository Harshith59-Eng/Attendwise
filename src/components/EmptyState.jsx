import React from 'react';
import { BookOpen, Plus, RotateCcw } from 'lucide-react';

export default function EmptyState({
  icon: Icon = BookOpen,
  title = 'No subjects added yet',
  description = 'Add your first subject to start tracking attendance percentages, safe margins, and personalized recovery alerts.',
  onAddSubject,
  onLoadSample,
}) {
  return (
    <div className="glass-card rounded-2xl p-10 text-center max-w-xl mx-auto">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/25 text-indigo-400">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-white">{title}</h3>
      <p className="mt-2 text-sm text-slate-400 leading-relaxed">{description}</p>
      {(onAddSubject || onLoadSample) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onAddSubject && (
            <button
              type="button"
              onClick={onAddSubject}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 hover:from-indigo-500 hover:to-blue-500 transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Your First Subject
            </button>
          )}
          {onLoadSample && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-200 transition cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 text-indigo-300" />
              Load Sample Subjects
            </button>
          )}
        </div>
      )}
    </div>
  );
}
