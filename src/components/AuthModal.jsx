import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User,
  Cloud,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { useAuth, getFriendlyAuthError } from '../context/AuthContext.jsx';

export default function AuthModal({ open, onClose, onSuccess }) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, isConfigured } =
    useAuth();

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup' | 'reset'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setInfoMessage('');
    setPassword('');
    setSubmitting(false);
  }, [open, mode]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const user = await signInWithGoogle();
      onSuccess?.(user, 'google');
      onClose();
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setError(getFriendlyAuthError(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await resetPassword(trimmedEmail);
        setInfoMessage('Password reset email sent. Check your inbox (and spam folder).');
      } catch (err) {
        setError(getFriendlyAuthError(err));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (mode === 'signup' && name.trim().length > 120) {
      setError('Display name must be 120 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'signup'
          ? await signUpWithEmail(trimmedEmail, password, name)
          : await signInWithEmail(trimmedEmail, password);
      onSuccess?.(user, mode);
      onClose();
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl glass-card border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-navy-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-500/30 text-indigo-300">
              <Cloud className="h-4 w-4" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-base font-semibold text-white">
                {mode === 'signin'
                  ? 'Sign In to Sync'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Reset Password'}
              </h2>
              <p className="text-xs text-slate-400">
                {mode === 'reset'
                  ? 'We will email you a password reset link.'
                  : 'Back up and sync attendance across devices.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-50"
            aria-label="Close sign-in modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!isConfigured ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-100 leading-relaxed">
              Firebase environment variables are not configured in this build. You can keep using
              AttendWise in Guest Mode with LocalStorage.
            </div>
          ) : (
            <>
              {mode !== 'reset' && (
                <>
                  {/* Mode Tabs */}
                  <div className="grid grid-cols-2 rounded-xl bg-navy-950/80 p-1 border border-white/10">
                    <button
                      type="button"
                      onClick={() => setMode('signin')}
                      className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                        mode === 'signin'
                          ? 'bg-indigo-600 text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('signup')}
                      className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                        mode === 'signup'
                          ? 'bg-indigo-600 text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>

                  {/* Google Button */}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleGoogle}
                    className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-semibold text-sm py-2.5 px-4 shadow transition cursor-pointer disabled:opacity-60"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-white/10" />
                    <span className="px-3 text-[11px] uppercase tracking-wider text-slate-500 font-medium">
                      or with email
                    </span>
                    <div className="flex-grow border-t border-white/10" />
                  </div>
                </>
              )}

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {infoMessage && (
                <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Display Name <span className="text-slate-500">(optional)</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        id="auth-name"
                        type="text"
                        placeholder="e.g., Harshith"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-xl bg-navy-950/80 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-400 transition"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl bg-navy-950/80 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-400 transition"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-password" className="text-xs font-medium text-slate-300">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={() => setMode('reset')}
                          className="text-[11px] font-medium text-indigo-300 hover:text-indigo-200 transition cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                      <input
                        id="auth-password"
                        type="password"
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        placeholder="At least 6 characters"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-xl bg-navy-950/80 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-400 transition"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-950/60 transition cursor-pointer disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {mode === 'signin'
                    ? 'Sign In'
                    : mode === 'signup'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                </button>
              </form>

              {mode === 'reset' && (
                <button
                  type="button"
                  onClick={() => setMode('signin')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Sign In
                </button>
              )}

              <p className="text-[11px] text-center text-slate-500 leading-relaxed">
                Don&apos;t want an account? Close this dialog to continue using AttendWise locally in Guest Mode.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
