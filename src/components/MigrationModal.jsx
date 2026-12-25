import React from 'react';
import { CloudUpload, Sparkles, Loader2 } from 'lucide-react';

export default function MigrationModal({
  open,
  localCount = 0,
  localTarget = 75,
  migrating = false,
  onImport,
  onSkip,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl glass-card border border-indigo-400/25 p-6 shadow-2xl space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300">
            <CloudUpload className="h-5 w-5" />
          </div>
          <div>
            <h3 id="migration-modal-title" className="text-base font-semibold text-white">
              Import Local Data to Your Account?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Your cloud account is currently empty, and we found{' '}
              <strong className="text-white">
                {localCount} subject{localCount === 1 ? '' : 's'}
              </strong>{' '}
              (target <strong className="text-indigo-300">{localTarget}%</strong>) saved in this
              browser.
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-navy-950/70 border border-white/10 p-3.5 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
          <Sparkles className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
          <span>
            Importing copies your existing subjects to Cloud Firestore so they stay synced on every
            device you sign into.
          </span>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={migrating}
            onClick={onSkip}
            className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition cursor-pointer disabled:opacity-50"
          >
            Start Fresh (Empty)
          </button>
          <button
            type="button"
            disabled={migrating}
            onClick={onImport}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 transition cursor-pointer disabled:opacity-60"
          >
            {migrating && <Loader2 className="h-4 w-4 animate-spin" />}
            Import {localCount} Subject{localCount === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>
  );
}
