import React, { useEffect, useState } from 'react';
import { PRESET_TARGETS, clampTarget } from '../utils/attendance.js';
import { Target } from 'lucide-react';

export default function TargetSelector({ target, onChange, compact = false }) {
  const isPreset = PRESET_TARGETS.includes(Number(target));
  const [customActive, setCustomActive] = useState(!isPreset);
  const [customValue, setCustomValue] = useState(String(target));
  const [customError, setCustomError] = useState('');

  useEffect(() => {
    setCustomValue(String(target));
    if (!PRESET_TARGETS.includes(Number(target))) {
      setCustomActive(true);
    }
  }, [target]);

  const handlePreset = (val) => {
    setCustomActive(false);
    setCustomError('');
    setCustomValue(String(val));
    onChange(val);
  };

  const handleCustomClick = () => {
    setCustomActive(true);
    setCustomValue(String(target));
    setCustomError('');
  };

  const handleCustomChange = (e) => {
    const raw = e.target.value;
    setCustomValue(raw);
    if (raw === '') {
      setCustomError('Enter 1–100');
      return;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 1 || num > 100) {
      setCustomError('1–100%');
      return;
    }
    setCustomError('');
    onChange(clampTarget(num));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 mr-0.5">
          <Target className="h-3.5 w-3.5 text-indigo-400" />
          Target:
        </span>
      )}
      <div className="inline-flex items-center rounded-xl bg-navy-900/90 p-1 border border-white/10">
        {PRESET_TARGETS.map((preset) => {
          const active = !customActive && Number(target) === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => handlePreset(preset)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-sm shadow-indigo-500/30'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              {preset}%
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleCustomClick}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
            customActive
              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/30'
              : 'text-slate-300 hover:text-white hover:bg-white/5'
          }`}
        >
          Custom
        </button>
      </div>

      {customActive && (
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <input
              type="number"
              min="1"
              max="100"
              step="0.5"
              value={customValue}
              onChange={handleCustomChange}
              aria-label="Custom target percentage"
              className={`w-20 rounded-lg bg-navy-900 border px-2.5 py-1.5 pr-6 text-xs font-semibold text-white outline-none transition ${
                customError
                  ? 'border-rose-500/70 focus:border-rose-400'
                  : 'border-indigo-500/40 focus:border-indigo-400'
              }`}
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">
              %
            </span>
          </div>
          {customError && <span className="text-[11px] text-rose-400">{customError}</span>}
        </div>
      )}
    </div>
  );
}
