import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar.jsx';
import SubjectModal from './components/SubjectModal.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Toast from './components/Toast.jsx';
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

const VALID_PAGES = new Set(NAV_ITEMS.map((item) => item.id));

function readInitialPage() {
  if (typeof window === 'undefined') return 'dashboard';
  const hash = window.location.hash.replace('#', '').trim().toLowerCase();
  return VALID_PAGES.has(hash) ? hash : 'dashboard';
}

function readInitialState() {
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
  const [state, setState] = useState(readInitialState);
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
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // Persist to LocalStorage whenever state changes
  useEffect(() => {
    saveToStorage(state);
  }, [state]);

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

  const summary = useMemo(
    () => calculateOverallMetrics(state.subjects, state.target),
    [state.subjects, state.target]
  );

  const handleNavigate = useCallback((pageId) => {
    if (VALID_PAGES.has(pageId)) {
      setActivePage(pageId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleTargetChange = useCallback((nextTarget) => {
    setState((prev) => ({
      ...prev,
      target: clampTarget(nextTarget),
    }));
  }, []);

  const handleOpenAddModal = useCallback(() => {
    setSubjectModal({ open: true, mode: 'add', subject: null });
  }, []);

  const handleOpenEditModal = useCallback((subject) => {
    setSubjectModal({ open: true, mode: 'edit', subject });
  }, []);

  const handleSaveSubject = useCallback(
    (normalized, editingId) => {
      const now = new Date().toISOString();
      if (editingId) {
        setState((prev) => ({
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
        setState((prev) => ({
          ...prev,
          subjects: [...prev.subjects, newSubject],
        }));
        showToast(`Added "${normalized.name}".`, 'success');
      }
    },
    [showToast]
  );

  const handleRequestDelete = useCallback((subject) => {
    setDeleteDialog({ open: true, subject });
  }, []);

  const handleConfirmDelete = useCallback(() => {
    const targetSubj = deleteDialog.subject;
    if (!targetSubj) return;
    const prevSubjects = state.subjects;
    setState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== targetSubj.id),
    }));
    setDeleteDialog({ open: false, subject: null });
    showToast(`Deleted "${targetSubj.name}".`, 'info', () => {
      setState((prev) => ({ ...prev, subjects: prevSubjects }));
    });
  }, [deleteDialog.subject, state.subjects, showToast]);

  const handleMarkPresent = useCallback(
    (subjectId) => {
      const prevSubjects = state.subjects;
      const found = prevSubjects.find((s) => s.id === subjectId);
      if (!found) return;

      setState((prev) => ({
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
        setState((prev) => ({ ...prev, subjects: prevSubjects }));
      });
    },
    [state.subjects, showToast]
  );

  const handleMarkAbsent = useCallback(
    (subjectId) => {
      const prevSubjects = state.subjects;
      const found = prevSubjects.find((s) => s.id === subjectId);
      if (!found) return;

      setState((prev) => ({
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
        setState((prev) => ({ ...prev, subjects: prevSubjects }));
      });
    },
    [state.subjects, showToast]
  );

  const handleOpenCalculator = useCallback(
    (selection = 'overall') => {
      setCalcSelection(selection);
      handleNavigate('calculator');
    },
    [handleNavigate]
  );

  const handleLoadSample = useCallback(() => {
    setState({
      version: 1,
      target: 75,
      subjects: getSampleSubjects(),
    });
    showToast('Loaded sample semester subjects.', 'success');
  }, [showToast]);

  const handleExport = useCallback(() => {
    exportBackupJson(state);
    showToast('Backup exported as JSON.', 'success');
  }, [state, showToast]);

  const handleConfirmReset = useCallback(() => {
    clearStorage();
    const blankState = {
      version: 1,
      target: 75,
      subjects: [],
    };
    saveToStorage(blankState);
    setState(blankState);
    setResetDialogOpen(false);
    setCalcSelection('overall');
    showToast('All attendance data has been reset.', 'info');
  }, [showToast]);

  return (
    <div className="min-h-screen text-slate-100">
      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        alertCount={summary.counts.belowTarget}
        target={state.target}
        subjectCount={summary.counts.total}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        onExport={handleExport}
        onResetClick={() => setResetDialogOpen(true)}
      />

      {/* Main Content Area */}
      <main className="lg:pl-64 pb-24 lg:pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {activePage === 'dashboard' && (
            <Dashboard
              summary={summary}
              target={state.target}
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
              target={state.target}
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
              target={state.target}
              onTargetChange={handleTargetChange}
              initialSelection={calcSelection}
            />
          )}

          {activePage === 'analytics' && (
            <Analytics
              summary={summary}
              target={state.target}
              onTargetChange={handleTargetChange}
              onAddSubject={handleOpenAddModal}
              onLoadSample={handleLoadSample}
            />
          )}

          {activePage === 'alerts' && (
            <Alerts
              summary={summary}
              target={state.target}
              onTargetChange={handleTargetChange}
              onOpenCalculator={handleOpenCalculator}
              onAddSubject={handleOpenAddModal}
              onLoadSample={handleLoadSample}
              onExport={handleExport}
              onResetClick={() => setResetDialogOpen(true)}
            />
          )}

          <footer className="mt-12 pt-5 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <p>AttendWise – Smart Attendance Manager • Saved locally in your browser</p>
            <p>Attendance Margin Calculator (#31)</p>
          </footer>
        </div>
      </main>

      {/* Modals */}
      <SubjectModal
        open={subjectModal.open}
        mode={subjectModal.mode}
        initialSubject={subjectModal.subject}
        existingSubjects={state.subjects}
        target={state.target}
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
        message="This will permanently clear all subjects, class records, and custom target settings stored in your browser's LocalStorage. Export a JSON backup first if you want to keep a copy."
        confirmLabel="Yes, Reset Everything"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setResetDialogOpen(false)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
