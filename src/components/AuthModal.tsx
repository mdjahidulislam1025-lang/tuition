import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import type { Language } from '../types/tuition';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  initialMode?: 'signin' | 'signup';
  preferredRole?: 'guardian' | 'tutor';
}

export function AuthModal({
  open,
  onClose,
  lang,
  initialMode = 'signin',
  preferredRole = 'guardian',
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const formatFirebaseError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/operation-not-allowed') {
      return lang === 'bn'
        ? 'ইমেইল/পাসওয়ার্ড লগইন Firebase Console-এ এখনো চালু করা হয়নি। এখন অনুগ্রহ করে "Continue with Google" ব্যবহার করুন।'
        : 'Email/Password sign-in is not enabled in Firebase Console yet. Please use "Continue with Google" or enable Email/Password under Authentication → Sign-in method.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return lang === 'bn' ? 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়।' : 'Invalid email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return lang === 'bn'
        ? 'এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট তৈরি করা হয়েছে। Sign In করুন।'
        : 'An account already exists with this email. Please Sign In.';
    }
    if (code === 'auth/weak-password') {
      return lang === 'bn' ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return lang === 'bn' ? 'লগইন উইন্ডো বন্ধ করা হয়েছে।' : 'Sign-in popup was closed.';
    }
    return err instanceof Error ? err.message : 'Authentication failed.';
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setNotice(
          lang === 'bn'
            ? 'অ্যাকাউন্ট তৈরি হয়েছে! আপনার ইমেইলে পাঠানো Verification লিংক নিশ্চিত করে পুনরায় লগইন করুন।'
            : 'Account created! Please verify your email address from your inbox before continuing.'
        );
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onClose();
      }
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#063B37]/65 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl">
        <div className="px-6 py-4 bg-[#063B37] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#80CBC4]" />
            <h2 className="text-base font-bold">
              {mode === 'signup'
                ? lang === 'bn'
                  ? preferredRole === 'tutor'
                    ? 'শিক্ষক অ্যাকাউন্ট তৈরি'
                    : 'অভিভাবক অ্যাকাউন্ট তৈরি'
                  : preferredRole === 'tutor'
                    ? 'Create Tutor Account'
                    : 'Create Guardian Account'
                : lang === 'bn'
                  ? 'Tuition Media সাইন ইন'
                  : 'Sign In to Tuition Media'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/15" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Google Sign-In works for Guardian, Tutor, and auto-detects Admin email without exposing Admin option */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="w-full h-12 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#063B37] text-sm font-semibold flex items-center justify-center gap-3 transition-colors shadow-sm disabled:opacity-50"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
            </svg>
            <span>{lang === 'bn' ? 'Google দিয়ে এগিয়ে যান' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="flex-1 h-px bg-slate-200" />
            <span>{lang === 'bn' ? 'অথবা ইমেইল ব্যবহার করুন' : 'or use email'}</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signin' ? 'bg-white text-[#063B37] shadow-sm' : 'text-slate-600'
              }`}
            >
              {lang === 'bn' ? 'সাইন ইন' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-white text-[#063B37] shadow-sm' : 'text-slate-600'
              }`}
            >
              {lang === 'bn' ? 'অ্যাকাউন্ট তৈরি' : 'Create Account'}
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'bn' ? 'ইমেইল' : 'Email'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#01796F]"
              />
            </div>

            {error && <p className="text-xs font-medium text-rose-700 leading-relaxed">{error}</p>}
            {notice && <p className="text-xs font-medium text-emerald-700 leading-relaxed">{notice}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#01796F] hover:bg-[#01635B] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {mode === 'signup' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              <span>
                {mode === 'signup'
                  ? lang === 'bn'
                    ? 'নতুন অ্যাকাউন্ট তৈরি করুন'
                    : 'Create Account'
                  : lang === 'bn'
                    ? 'সাইন ইন করুন'
                    : 'Sign In'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
