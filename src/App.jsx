import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar.jsx';
import SubjectModal from './components/SubjectModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Toast from './components/Toast.jsx';
import AuthModal from './components/AuthModal.jsx';
import MigrationModal from './components/MigrationModal.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Subjects from './pages/Subjects.jsx';
import Calculator from './pages/Calculator.jsx';
import Analytics from './pages/Analytics.jsx';
import Alerts from './pages/Alerts.jsx';
import { calculateOverallMetrics, clampTarget } from './utils/attendance.js';
import {
  clearStorage,
  createId,
  exportBackupJson,
  loadFromStorage,
  saveToStorage,
} from './utils/storage.js';
import { getSampleSubjects } from './data/sampleSubjects.js';
import { useAuth } from './context/AuthContext.jsx';
import {
  batchReplaceSubjects,
  createOrRestoreSubject,
  deleteSubjectDoc,
  ensureUserDoc,
  fetchSubjectsOnce,
  saveUserTarget,
  subscribeSubjects,
  subscribeUserSettings,
  updateSubjectDoc,
} from './services/firestoreService.js';

const VALID_PAGES = new Set(NAV_ITEMS.map((item) => item.id));

function readInitialPage() {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  return VALID_PAGES.has(hash) ? hash : 'dashboard';
}

function readInitialLocalState() {
  const saved = loadFromStorage();
  if (saved) return saved;
  const seeded = {
    version: 1,
    target: 75,
    subjects: getSampleSubjects(),
  };
  saveToStorage(seeded);
  return seeded;
}

export default function App() {
  const { user, authLoading, isConfigured, signOut } = useAuth();

  const [localState, setLocalState] = useState(readInitialLocalState);
  const [cloudState, setCloudState] = useState({ version: 1, target: 75, subjects: [] });
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'

  const [activePage, setActivePage] = useState(readInitialPage);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calcSelection, setCalcSelection] = useState('overall');

  const [subjectModal, setSubjectModal] = useState({
    open: false,
    mode: 'add',
    subject: null,
  });

  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    subject: null,
  });

  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [migrationState, setMigrationState] = useState({
    open: false,
    migrating: false,
  });

  const promptedMigrationUidRef = useRef(new Set());
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const isCloudMode = Boolean(user && isConfigured);
  const activeState = isCloudMode ? cloudState : localState;

  const showToast = useCallback((message, type = 'info', onUndo = null) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type, onUndo });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, onUndo ? 5500 : 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist guest mode changes to LocalStorage
  useEffect(() => {
    saveToStorage(localState);
  }, [localState]);

  // Connect to Cloud Firestore when user is authenticated
  useEffect(() => {
    if (!isCloudMode || !user) {
      setSyncStatus('local');
      setMigrationState({ open: false, migrating: false });
      return undefined;
    }

    let cancelled = false;
    setSyncStatus('syncing');

    // Subscribe to user settings (target %) and subjects collection in real time
    const unsubSettings = subscribeUserSettings(
      user.uid,
      (res) => {
        if (cancelled) return;
        setCloudState((prev) => ({ ...prev, target: res.target }));
        setSyncStatus('synced');
      },
      (err) => {
        if (cancelled) return;
        console.error('Firestore settings sync error:', err);
        setSyncStatus('error');
        showToast('Could not sync settings with Cloud Firestore.', 'warning');
      }
    );

    const unsubSubjects = subscribeSubjects(
      user.uid,
      (subjects) => {
        if (cancelled) return;
        setCloudState((prev) => ({ ...prev, subjects }));
        setSyncStatus('synced');
      },
      (err) => {
        if (cancelled) return;
        console.error('Firestore subjects sync error:', err);
        setSyncStatus('error');
        showToast('Could not sync subjects with Cloud Firestore.', 'warning');
      }
    );

    // Ensure user profile doc exists and check for first-time local data import
    (async () => {
      try {
        await ensureUserDoc(user, 75);
        if (cancelled) return;

        if (!promptedMigrationUidRef.current.has(user.uid)) {
          const existingSubjects = await fetchSubjectsOnce(user.uid);
          if (cancelled) return;
          const savedLocal = loadFromStorage();
          if (existingSubjects.length === 0 && savedLocal && savedLocal.subjects.length > 0) {
            promptedMigrationUidRef.current.add(user.uid);
            setMigrationState({ open: true, migrating: false });
          } else {
            promptedMigrationUidRef.current.add(user.uid);
          }
        }
      } catch (err) {
        if (cancelled) return;
        console.error('Firestore initialization error:', err);
        setSyncStatus('error');
      }
    })();

    return () => {
      cancelled = true;
      unsubSettings();
      unsubSubjects();
    };
  }, [isCloudMode, user, showToast]);

  // Keep URL hash synced with active page
  useEffect(() => {
    if (window.location.hash !== `#${activePage}`) {
      window.history.replaceState(null, '', `#${activePage}`);
    }
  }, [activePage]);

  // Listen to manual hash changes (browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const next = readInitialPage();
      setActivePage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const summary = useMemo(
    () => calculateOverallMetrics(activeState.subjects, activeState.target),
    [activeState.subjects, activeState.target]
  );

  const handleNavigate = useCallback((pageId) => {
    if (VALID_PAGES.has(pageId)) {
      setActivePage(pageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleTargetChange = useCallback(
    async (nextTarget) => {
      const clamped = clampTarget(nextTarget);
      if (isCloudMode && user) {
        setCloudState((prev) => ({ ...prev, target: clamped }));
        try {
          setSyncStatus('syncing');
          await saveUserTarget(user.uid, clamped, user);
          setSyncStatus('synced');
        } catch (err) {
          console.error('Target update failed:', err);
          setSyncStatus('error');
          showToast('Failed to save target to cloud.', 'warning');
        }
        return;
      }

      setLocalState((prev) => ({
        ...prev,
        target: clamped,
      }));
    },
    [isCloudMode, user, showToast]
  );

  const handleOpenAddModal = useCallback(() => {
    setSubjectModal({ open: true, mode: 'add', subject: null });
  }, []);

  const handleOpenEditModal = useCallback((subject) => {
    setSubjectModal({ open: true, mode: 'edit', subject });
  }, []);

  const handleSaveSubject = useCallback(
    async (normalized, editingId) => {
      const now = new Date().toISOString();

      if (isCloudMode && user) {
        try {
          setSyncStatus('syncing');
          if (editingId) {
            await updateSubjectDoc(user.uid, editingId, normalized);
            showToast(`Updated "${normalized.name}".`, 'success');
          } else {
            const newSubject = {
              id: createId(),
              ...normalized,
              updatedAt: now,
            };
            await createOrRestoreSubject(user.uid, newSubject);
            showToast(`Added "${normalized.name}".`, 'success');
          }
          setSyncStatus('synced');
        } catch (err) {
          console.error('Save subject failed:', err);
          setSyncStatus('error');
          showToast('Could not save subject to Cloud Firestore.', 'warning');
        }
        return;
      }

      if (editingId) {
        setLocalState((prev) => ({
          ...prev,
          subjects: prev.subjects.map((s) =>
            s.id === editingId ? { ...s, ...normalized, updatedAt: now } : s
          ),
        }));
        showToast(`Updated "${normalized.name}".`, 'success');
      } else {
        const newSubject = {
          id: createId(),
          ...normalized,
          updatedAt: now,
        };
        setLocalState((prev) => ({
          ...prev,
          subjects: [...prev.subjects, newSubject],
        }));
        showToast(`Added "${normalized.name}".`, 'success');
      }
    },
    [isCloudMode, user, showToast]
  );

  const handleRequestDelete = useCallback((subject) => {
    setDeleteDialog({ open: true, subject });
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    const targetSubj = deleteDialog.subject;
    if (!targetSubj) return;
    setDeleteDialog({ open: false, subject: null });

    if (isCloudMode && user) {
      try {
        setSyncStatus('syncing');
        await deleteSubjectDoc(user.uid, targetSubj.id);
        setSyncStatus('synced');
        showToast(`Deleted "${targetSubj.name}".`, 'info', async () => {
          try {
            await createOrRestoreSubject(user.uid, targetSubj);
          } catch (err) {
            console.error('Undo delete failed:', err);
            showToast('Could not restore subject.', 'warning');
          }
        });
      } catch (err) {
        console.error('Delete subject failed:', err);
        setSyncStatus('error');
        showToast('Could not delete subject from Cloud Firestore.', 'warning');
      }
      return;
    }

    const prevSubjects = localState.subjects;
    setLocalState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== targetSubj.id),
    }));
    showToast(`Deleted "${targetSubj.name}".`, 'info', () => {
      setLocalState((prev) => ({ ...prev, subjects: prevSubjects }));
    });
  }, [deleteDialog.subject, isCloudMode, user, localState.subjects, showToast]);

  const handleMarkPresent = useCallback(
    async (subjectId) => {
      const found = activeState.subjects.find((s) => s.id === subjectId);
      if (!found) return;

      if (isCloudMode && user) {
        const previousSnapshot = { ...found };
        try {
          setSyncStatus('syncing');
          await updateSubjectDoc(user.uid, subjectId, {
            ...found,
            conducted: found.conducted + 1,
            attended: found.attended + 1,
          });
          setSyncStatus('synced');
          showToast(`Marked Present in ${found.name}.`, 'success', async () => {
            try {
              await updateSubjectDoc(user.uid, subjectId, previousSnapshot);
            } catch (err) {
              console.error('Undo failed:', err);
              showToast('Could not undo last change.', 'warning');
            }
          });
        } catch (err) {
          console.error('Mark present failed:', err);
          setSyncStatus('error');
          showToast('Failed to update attendance in cloud.', 'warning');
        }
        return;
      }

      const prevSubjects = localState.subjects;
      setLocalState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                conducted: s.conducted + 1,
                attended: s.attended + 1,
                updatedAt: new Date().toISOString(),
              }
            : s
        ),
      }));
      showToast(`Marked Present in ${found.name}.`, 'success', () => {
        setLocalState((prev) => ({ ...prev, subjects: prevSubjects }));
      });
    },
    [activeState.subjects, isCloudMode, user, localState.subjects, showToast]
  );

  const handleMarkAbsent = useCallback(
    async (subjectId) => {
      const found = activeState.subjects.find((s) => s.id === subjectId);
      if (!found) return;

      if (isCloudMode && user) {
        const previousSnapshot = { ...found };
        try {
          setSyncStatus('syncing');
          await updateSubjectDoc(user.uid, subjectId, {
            ...found,
            conducted: found.conducted + 1,
          });
          setSyncStatus('synced');
          showToast(`Marked Absent in ${found.name}.`, 'warning', async () => {
            try {
              await updateSubjectDoc(user.uid, subjectId, previousSnapshot);
            } catch (err) {
              console.error('Undo failed:', err);
              showToast('Could not undo last change.', 'warning');
            }
          });
        } catch (err) {
          console.error('Mark absent failed:', err);
          setSyncStatus('error');
          showToast('Failed to update attendance in cloud.', 'warning');
        }
        return;
      }

      const prevSubjects = localState.subjects;
      setLocalState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId
            ? {
                ...s,
                conducted: s.conducted + 1,
                updatedAt: new Date().toISOString(),
              }
            : s
        ),
      }));
      showToast(`Marked Absent in ${found.name}.`, 'warning', () => {
        setLocalState((prev) => ({ ...prev, subjects: prevSubjects }));
      });
    },
    [activeState.subjects, isCloudMode, user, localState.subjects, showToast]
  );

  const handleOpenCalculator = useCallback(
    (selection = 'overall') => {
      setCalcSelection(selection);
      handleNavigate('calculator');
    },
    [handleNavigate]
  );

  const handleLoadSample = useCallback(async () => {
    const samples = getSampleSubjects();
    if (isCloudMode && user) {
      try {
        setSyncStatus('syncing');
        await batchReplaceSubjects(user.uid, samples, 75, user);
        setSyncStatus('synced');
        showToast('Loaded sample semester subjects to your account.', 'success');
      } catch (err) {
        console.error('Load sample failed:', err);
        setSyncStatus('error');
        showToast('Could not load sample subjects to cloud.', 'warning');
      }
      return;
    }

    setLocalState({
      version: 1,
      target: 75,
      subjects: samples,
    });
    showToast('Loaded sample semester subjects.', 'success');
  }, [isCloudMode, user, showToast]);

  const handleExport = useCallback(() => {
    exportBackupJson(activeState);
    showToast('Backup exported as JSON.', 'success');
  }, [activeState, showToast]);

  const handleConfirmReset = useCallback(async () => {
    setResetDialogOpen(false);
    setCalcSelection('overall');

    if (isCloudMode && user) {
      try {
        setSyncStatus('syncing');
        await batchReplaceSubjects(user.uid, [], 75, user);
        setSyncStatus('synced');
        showToast('All cloud attendance data has been reset.', 'info');
      } catch (err) {
        console.error('Cloud reset failed:', err);
        setSyncStatus('error');
        showToast('Could not reset cloud data.', 'warning');
      }
      return;
    }

    clearStorage();
    const blankState = {
      version: 1,
      target: 75,
      subjects: [],
    };
    saveToStorage(blankState);
    setLocalState(blankState);
    showToast('All attendance data has been reset.', 'info');
  }, [isCloudMode, user, showToast]);

  const handleImportLocalToCloud = useCallback(async () => {
    if (!user) return;
    setMigrationState({ open: true, migrating: true });
    try {
      const savedLocal = loadFromStorage() || localState;
      await batchReplaceSubjects(user.uid, savedLocal.subjects, savedLocal.target, user);
      setMigrationState({ open: false, migrating: false });
      showToast(
        `Imported ${savedLocal.subjects.length} subject${savedLocal.subjects.length === 1 ? '' : 's'} to your cloud account.`,
        'success'
      );
    } catch (err) {
      console.error('Migration failed:', err);
      setMigrationState({ open: true, migrating: false });
      showToast('Failed to import local data. Please try again.', 'warning');
    }
  }, [user, localState, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut();
      setCloudState({ version: 1, target: 75, subjects: [] });
      showToast('Signed out. Switched back to Guest Mode.', 'info');
    } catch (err) {
      console.error('Sign out failed:', err);
      showToast('Could not sign out. Please try again.', 'warning');
    }
  }, [signOut, showToast]);

  const handleAuthSuccess = useCallback(
    (signedInUser, actionType) => {
      const label = signedInUser?.displayName || signedInUser?.email || 'your account';
      showToast(
        actionType === 'signup' ? `Welcome, ${label}!` : `Signed in as ${label}.`,
        'success'
      );
    },
    [showToast]
  );

  return (
    <div className="min-h-screen text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        alertCount={summary.counts.belowTarget}
        target={activeState.target}
        subjectCount={summary.counts.total}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onExport={handleExport}
        onResetClick={() => setResetDialogOpen(true)}
        user={user}
        authLoading={authLoading}
        syncStatus={syncStatus}
        isFirebaseConfigured={isConfigured}
        onSignInClick={() => setAuthModalOpen(true)}
        onSignOutClick={handleSignOut}
      />

      {/* Main Content Area */}
      <main className="lg:pl-64 pb-24 lg:pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activePage === 'dashboard' && (
            <Dashboard
              summary={summary}
              target={activeState.target}
              onTargetChange={handleTargetChange}
              onAddSubject={handleOpenAddModal}
              onEditSubject={handleOpenEditModal}
              onMarkPresent={handleMarkPresent}
              onMarkAbsent={handleMarkAbsent}
              onOpenCalculator={handleOpenCalculator}
              onNavigate={handleNavigate}
              onLoadSample={handleLoadSample}
            />
          )}

          {activePage === 'subjects' && (
            <Subjects
              summary={summary}
              target={activeState.target}
              onTargetChange={handleTargetChange}
              onAddSubject={handleOpenAddModal}
              onEditSubject={handleOpenEditModal}
              onDeleteSubject={handleRequestDelete}
              onMarkPresent={handleMarkPresent}
              onMarkAbsent={handleMarkAbsent}
              onOpenCalculator={handleOpenCalculator}
              onLoadSample={handleLoadSample}
            />
          )}

          {activePage === 'calculator' && (
            <Calculator
              summary={summary}
              target={activeState.target}
              onTargetChange={handleTargetChange}
              initialSelection={calcSelection}
            />
          )}

          {activePage === 'analytics' && (
            <Analytics
              summary={summary}
              target={activeState.target}
              onTargetChange={handleTargetChange}
              onAddSubject={handleOpenAddModal}
              onLoadSample={handleLoadSample}
            />
          )}

          {activePage === 'alerts' && (
            <Alerts
              summary={summary}
              target={activeState.target}
              onTargetChange={handleTargetChange}
              onOpenCalculator={handleOpenCalculator}
              onAddSubject={handleOpenAddModal}
              onLoadSample={handleLoadSample}
              onExport={handleExport}
              onResetClick={() => setResetDialogOpen(true)}
              isCloudMode={isCloudMode}
              userEmail={user?.email || ''}
              onSignInClick={() => setAuthModalOpen(true)}
              isFirebaseConfigured={isConfigured}
            />
          )}

          <footer className="mt-12 pt-5 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>
              AttendWise – Smart Attendance Manager •{' '}
              {isCloudMode ? 'Synced with Cloud Firestore' : 'Saved locally in your browser'}
            </p>
            <p>Attendance Margin Calculator (#31)</p>
          </footer>
        </div>
      </main>

      {/* Modals */}
      <SubjectModal
        open={subjectModal.open}
        mode={subjectModal.mode}
        initialSubject={subjectModal.subject}
        existingSubjects={activeState.subjects}
        target={activeState.target}
        onSave={handleSaveSubject}
        onClose={() => setSubjectModal({ open: false, mode: 'add', subject: null })}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        title="Delete Subject?"
        message={
          deleteDialog.subject
            ? `Are you sure you want to remove "${deleteDialog.subject.name}" (${deleteDialog.subject.attended}/${deleteDialog.subject.conducted} classes)? You can undo right after deleting.`
            : 'Are you sure you want to delete this subject?'
        }
        confirmLabel="Delete Subject"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteDialog({ open: false, subject: null })}
      />

      <ConfirmDialog
        open={resetDialogOpen}
        title="Reset All Attendance Data?"
        message={
          isCloudMode
            ? 'This will permanently clear all subjects and reset your target to 75% in your Cloud Firestore account. Export a JSON backup first if you want to keep a copy.'
            : "This will permanently clear all subjects, class records, and custom target settings stored in your browser's LocalStorage. Export a JSON backup first if you want to keep a copy."
        }
        confirmLabel="Yes, Reset Everything"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialogOpen(false)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <MigrationModal
        open={migrationState.open}
        localCount={localState.subjects.length}
        localTarget={localState.target}
        migrating={migrationState.migrating}
        onImport={handleImportLocalToCloud}
        onSkip={() => setMigrationState({ open: false, migrating: false })}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
