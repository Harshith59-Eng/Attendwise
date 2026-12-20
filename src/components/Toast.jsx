import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X, Undo2 } from 'lucide-react';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const styles = {
    success: {
      container: 'border-emerald-500/30 bg-[#0d1f22]/95 text-emerald-100',
      Icon: CheckCircle2,
      iconColor: 'text-emerald-400',
    },
    warning: {
      container: 'border-amber-500/30 bg-[#211a10]/95 text-amber-100',
      Icon: AlertTriangle,
      iconColor: 'text-amber-400',
    },
    info: {
      container: 'border-indigo-500/30 bg-[#121a31]/95 text-indigo-100',
      Icon: Info,
      iconColor: 'text-indigo-400',
    },
  };

  const config = styles[toast.type] || styles.info;
  const Icon = config.Icon;

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-[calc(100%-2rem)] sm:w-auto">
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md ${config.container}`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${config.iconColor}`} />
        <p className="text-sm font-medium flex-1">{toast.message}</p>
        {toast.onUndo && (
          <button
            type="button"
            onClick={() => {
              toast.onUndo();
              onDismiss();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs font-semibold text-white transition cursor-pointer"
          >
            <Undo2 className="h-3 w-3" />
            Undo
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
