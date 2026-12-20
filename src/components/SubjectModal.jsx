import React, { useEffect, useState } from 'react';
import { X, BookOpen, AlertCircle, Check } from 'lucide-react';
import {
  SUBJECT_COLORS,
  calculateAttendanceMetrics,
  formatPercent,
  validateSubjectInput,
} from '../utils/attendance.js';

export default function SubjectModal({
  open,
  mode = 'add',
  initialSubject = null,
  existingSubjects = [],
  target = 75,
  onSave,
  onClose,
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [conducted, setConducted] = useState('');
  const [attended, setAttended] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0].hex);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && initialSubject) {
      setName(initialSubject.name || '');
      setCode(initialSubject.code || '');
      setConducted(String(initialSubject.conducted ?? 0));
      setAttended(String(initialSubject.attended ?? 0));
      setColor(initialSubject.color || SUBJECT_COLORS[0].hex);
    } else {
      const nextColor = SUBJECT_COLORS[existingSubjects.length % SUBJECT_COLORS.length].hex;
      setName('');
      setCode('');
      setConducted('');
      setAttended('');
      setColor(nextColor);
    }
    setErrors({});
    setTouched({});
  }, [open, mode, initialSubject, existingSubjects.length]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const editingId = mode === 'edit' ? initialSubject?.id : null;

  const runLiveValidation = (nextValues) => {
    const result = validateSubjectInput(nextValues, existingSubjects, editingId);
    setErrors(result.errors);
    return result;
  };

  const handleFieldChange = (field, value) => {
    const nextValues = {
      name,
      code,
      conducted,
      attended,
      color,
      [field]: value,
    };
    if (field === 'name') setName(value);
    if (field === 'code') setCode(value);
    if (field === 'conducted') setConducted(value);
    if (field === 'attended') setAttended(value);
    if (field === 'color') setColor(value);

    setTouched((prev) => ({ ...prev, [field]: true }));
    if (Object.keys(touched).length > 0 || errors[field]) {
      runLiveValidation(nextValues);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setTouched({ name: true, code: true, conducted: true, attended: true });
    const result = runLiveValidation({ name, code, conducted, attended, color });
    if (!result.valid) return;
    onSave(result.normalized, editingId);
    onClose();
  };

  const conductedNum = Number(conducted);
  const attendedNum = Number(attended);
  const canPreview =
    conducted !== '' &&
    attended !== '' &&
    Number.isInteger(conductedNum) &&
    Number.isInteger(attendedNum) &&
    conductedNum >= 0 &&
    attendedNum >= 0 &&
    attendedNum <= conductedNum;

  const previewMetrics = canPreview
    ? calculateAttendanceMetrics(attendedNum, conductedNum, target)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subject-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl glass-card border border-white/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-navy-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 id="subject-modal-title" className="text-base font-semibold text-white">
                {mode === 'edit' ? 'Edit Subject' : 'Add New Subject'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'edit'
                  ? 'Update subject details or class counts.'
                  : 'Enter your subject and attendance counts to start tracking.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="subject-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Subject Name <span className="text-rose-400">*</span>
              </label>
              <input
                id="subject-name"
                type="text"
                autoFocus
                placeholder="e.g., Data Structures"
                value={name}
                onChange={(e) => handleFieldChange('name', e.target.value)}
                className={`w-full rounded-xl bg-navy-950/80 border px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition ${
                  errors.name && touched.name
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {errors.name && touched.name && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="subject-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                Code <span className="text-slate-500">(optional)</span>
              </label>
              <input
                id="subject-code"
                type="text"
                placeholder="CS301"
                value={code}
                onChange={(e) => handleFieldChange('code', e.target.value)}
                className={`w-full rounded-xl bg-navy-950/80 border px-3.5 py-2.5 text-sm text-white placeholder-slate-500 uppercase outline-none transition ${
                  errors.code && touched.code
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {errors.code && touched.code && (
                <p className="mt-1.5 text-xs text-rose-400">{errors.code}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="subject-conducted" className="block text-xs font-medium text-slate-300 mb-1.5">
                Total Classes Conducted <span className="text-rose-400">*</span>
              </label>
              <input
                id="subject-conducted"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                placeholder="0"
                value={conducted}
                onChange={(e) => handleFieldChange('conducted', e.target.value)}
                className={`w-full rounded-xl bg-navy-950/80 border px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition ${
                  errors.conducted && touched.conducted
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {errors.conducted && touched.conducted && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.conducted}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="subject-attended" className="block text-xs font-medium text-slate-300 mb-1.5">
                Classes Attended <span className="text-rose-400">*</span>
              </label>
              <input
                id="subject-attended"
                type="number"
                min="0"
                step="1"
                inputMode="numeric"
                placeholder="0"
                value={attended}
                onChange={(e) => handleFieldChange('attended', e.target.value)}
                className={`w-full rounded-xl bg-navy-950/80 border px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition ${
                  errors.attended && touched.attended
                    ? 'border-rose-500/70 focus:border-rose-400'
                    : 'border-white/10 focus:border-indigo-400'
                }`}
              />
              {errors.attended && touched.attended && (
                <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-400">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {errors.attended}
                </p>
              )}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-300 mb-2">Accent Color</span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_COLORS.map((swatch) => {
                const selected = color === swatch.hex;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    onClick={() => handleFieldChange('color', swatch.hex)}
                    title={swatch.label}
                    aria-label={swatch.label}
                    className={`h-8 w-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                      selected ? 'ring-2 ring-white ring-offset-2 ring-offset-navy-900 scale-105' : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && <Check className="h-4 w-4 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>

          {previewMetrics && (
            <div className="rounded-xl bg-navy-950/75 border border-white/10 p-3.5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                  Live Preview (Target {target}%)
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-200">
                  {previewMetrics.summaryText}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p
                  className={`text-xl font-bold tabular-nums ${
                    previewMetrics.status === 'no-data'
                      ? 'text-slate-400'
                      : previewMetrics.meetsTarget
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                  }`}
                >
                  {formatPercent(previewMetrics.percentage)}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {previewMetrics.attended}/{previewMetrics.conducted}
                </p>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 hover:from-indigo-500 hover:to-blue-500 transition cursor-pointer"
            >
              {mode === 'edit' ? 'Save Changes' : 'Add Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
