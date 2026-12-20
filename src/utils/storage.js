const STORAGE_KEY = 'attendwise_data_v1';

export const DEFAULT_STATE = {
  version: 1,
  target: 75,
  subjects: [],
};

/**
 * Safely load AttendWise state from LocalStorage.
 * Returns `null` when nothing has been saved yet so callers can seed starter data on first visit.
 */
export function loadFromStorage() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const target =
      Number.isFinite(Number(parsed.target)) && Number(parsed.target) >= 1 && Number(parsed.target) <= 100
        ? Math.round(Number(parsed.target) * 10) / 10
        : 75;

    const subjects = Array.isArray(parsed.subjects)
      ? parsed.subjects
          .filter((s) => s && typeof s === 'object' && typeof s.name === 'string' && s.name.trim())
          .map((s) => {
            const conducted = Math.max(0, Math.floor(Number(s.conducted) || 0));
            const attended = Math.min(conducted, Math.max(0, Math.floor(Number(s.attended) || 0)));
            return {
              id: typeof s.id === 'string' && s.id ? s.id : createId(),
              name: s.name.trim(),
              code: typeof s.code === 'string' ? s.code.trim().toUpperCase() : '',
              conducted,
              attended,
              color: typeof s.color === 'string' && s.color ? s.color : '#6366f1',
              updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
            };
          })
      : [];

    return { version: 1, target, subjects };
  } catch {
    return null;
  }
}

/**
 * Safely persist AttendWise state to LocalStorage.
 */
export function saveToStorage(state) {
  try {
    const payload = {
      version: 1,
      target: state.target,
      subjects: state.subjects,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove all saved AttendWise data from LocalStorage.
 */
export function clearStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate a collision-resistant client ID.
 */
export function createId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `subj_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Trigger JSON backup download of current attendance data.
 */
export function exportBackupJson(state) {
  const data = JSON.stringify(
    {
      app: 'AttendWise – Smart Attendance Manager',
      exportedAt: new Date().toISOString(),
      target: state.target,
      subjects: state.subjects,
    },
    null,
    2
  );
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `attendwise-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
