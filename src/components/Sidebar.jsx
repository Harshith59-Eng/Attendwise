import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Calculator,
  BarChart3,
  Bell,
  GraduationCap,
  Download,
  RotateCcw,
  Menu,
  X,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Loader2,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', Icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects', shortLabel: 'Subjects', Icon: BookOpen },
  { id: 'calculator', label: 'Calculator', shortLabel: 'Calc', Icon: Calculator },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Charts', Icon: BarChart3 },
  { id: 'alerts', label: 'Smart Alerts', shortLabel: 'Alerts', Icon: Bell },
];

export default function Sidebar({
  activePage,
  onNavigate,
  alertCount = 0,
  target = 75,
  subjectCount = 0,
  mobileMenuOpen,
  setMobileMenuOpen,
  onExport,
  onResetClick,
  user = null,
  authLoading = false,
  syncStatus = 'local',
  isFirebaseConfigured = false,
  onSignInClick,
  onSignOutClick,
}) {
  const handleSelect = (pageId) => {
    onNavigate(pageId);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-blue-500 to-violet-600 text-white shadow-lg shadow-indigo-900/50 group-hover:scale-105 transition">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white leading-tight">
              Attend<span className="gradient-text">Wise</span>
            </p>
            <p className="text-[11px] text-slate-400 font-medium">Smart Attendance</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Active Target Summary */}
      <div className="px-4 pt-4">
        <div className="rounded-xl bg-gradient-to-br from-indigo-500/12 to-violet-500/10 border border-indigo-400/20 px-3.5 py-2.5 flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-indigo-300 font-semibold">
              Active Target
            </p>
            <p className="text-sm font-bold text-white tabular-nums">{target}% Required</p>
          </div>
          <span className="rounded-lg bg-navy-900/80 border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-300 tabular-nums">
            {subjectCount} subj
          </span>
        </div>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600/90 to-blue-600/80 text-white shadow-lg shadow-indigo-950/60 border border-indigo-400/25'
                  : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {label}
              </span>
              {id === 'alerts' && alertCount > 0 && (
                <span
                  className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  }`}
                >
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Account & Data Actions */}
      <div className="p-3 border-t border-white/10 space-y-2">
        {/* Account / Sync Card */}
        {authLoading ? (
          <div className="rounded-xl bg-navy-950/70 border border-white/10 px-3 py-2.5 flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
            Checking account...
          </div>
        ) : user ? (
          <div className="rounded-xl bg-navy-950/75 border border-emerald-500/20 px-3 py-2.5 space-y-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white uppercase">
                {(user.displayName || user.email || 'U').slice(0, 1)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {user.displayName || 'Student Account'}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-white/5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-medium ${
                  syncStatus === 'error'
                    ? 'text-rose-300'
                    : syncStatus === 'syncing'
                      ? 'text-amber-300'
                      : 'text-emerald-300'
                }`}
              >
                {syncStatus === 'error' ? (
                  <CloudOff className="h-3 w-3" />
                ) : syncStatus === 'syncing' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Cloud className="h-3 w-3" />
                )}
                {syncStatus === 'error'
                  ? 'Sync issue'
                  : syncStatus === 'syncing'
                    ? 'Syncing...'
                    : 'Cloud synced'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignOutClick?.();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white transition cursor-pointer"
              >
                <LogOut className="h-3 w-3" />
                Sign out
              </button>
            </div>
          </div>
        ) : (
          isFirebaseConfigured && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSignInClick?.();
              }}
              className="w-full flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-indigo-600/20 to-blue-600/20 hover:from-indigo-600/35 hover:to-blue-600/35 border border-indigo-400/30 px-3.5 py-2.5 text-xs font-semibold text-indigo-100 transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Cloud className="h-3.5 w-3.5 text-indigo-300" />
                Sign In to Sync
              </span>
              <LogIn className="h-3.5 w-3.5 text-indigo-300" />
            </button>
          )
        )}

        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onExport();
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-sky-400" />
            Export Backup (JSON)
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onResetClick();
            }}
            className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-medium text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset All Data
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col bg-navy-900/90 backdrop-blur-xl border-r border-white/10">
        {renderSidebarContent()}
      </aside>

      {/* Mobile top header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-navy-900/90 backdrop-blur-xl border-b border-white/10">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow">
            <GraduationCap className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight text-white">
            Attend<span className="gradient-text">Wise</span>
          </span>
        </button>
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-indigo-500/15 border border-indigo-400/25 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 tabular-nums">
            Target {target}%
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="rounded-lg p-2 text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[82vw] h-full bg-navy-900 border-r border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-navy-900/95 backdrop-blur-xl border-t border-white/10 px-2 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 gap-1 py-1.5">
          {NAV_ITEMS.map(({ id, shortLabel, Icon }) => {
            const isActive = activePage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition cursor-pointer ${
                  isActive ? 'text-indigo-300 bg-indigo-500/12' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{shortLabel}</span>
                {id === 'alerts' && alertCount > 0 && (
                  <span className="absolute top-1 right-2.5 h-2 w-2 rounded-full bg-rose-400 ring-2 ring-navy-900" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
