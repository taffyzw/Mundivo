import React, { useEffect, useState } from 'react';
import { X, Lock, Mail, User as UserIcon, ShieldCheck, Sprout, TrendingUp, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { supabase } from '../../lib/supabase';
import {
  clearPendingAuthFlow,
  describeAuthError,
  getAuthRedirectUrl,
  markPendingAuthFlow,
  redactAuthDiagnostic,
  registerAccount,
  type AuthAction,
} from '../../lib/authSupport';

type AuthRole = Extract<UserRole, 'farmer' | 'investor'>;
type AuthMode = 'login' | 'signup' | 'reset' | 'recovery' | 'confirm-email';

const RESEND_COOLDOWN_MS = 60_000;

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, setIsAuthModalOpen, showToast, isPasswordRecovery, setIsPasswordRecovery } = useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmationPassword, setConfirmationPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AuthRole>('farmer');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [pendingEmail, setPendingEmail] = useState('');
  const [offerResend, setOfferResend] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState(0);
  const [clock, setClock] = useState(() => Date.now());

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('recovery');
      setError('');
      setOfferResend(false);
      setPassword('');
      setConfirmationPassword('');
    }
  }, [isPasswordRecovery]);

  // Keep the resend countdown ticking only while a cooldown is active.
  useEffect(() => {
    if (resendAvailableAt === 0) return;
    const tick = () => {
      const now = Date.now();
      setClock(now);
      if (now >= resendAvailableAt) setResendAvailableAt(0);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [resendAvailableAt]);

  if (!isAuthModalOpen && !isPasswordRecovery) return null;

  const resendSecondsLeft = resendAvailableAt > 0
    ? Math.max(0, Math.ceil((resendAvailableAt - clock) / 1000))
    : 0;

  const switchMode = (next: AuthMode) => {
    setMode(next); setError(''); setOfferResend(false); setPassword(''); setConfirmationPassword('');
    setPendingEmail('');
  };

  const closeModal = () => {
    setIsAuthModalOpen(false);
    setError('');
    setOfferResend(false);
    setPassword('');
    setConfirmationPassword('');
    if (mode === 'confirm-email') setMode('login');
  };

  const showAuthError = (err: unknown, action: AuthAction) => {
    const description = describeAuthError(err, action);
    console.error('Mundivo auth request failed:', { action, detail: redactAuthDiagnostic(description.detail) });
    setError(description.message);
    setOfferResend(description.canResendConfirmation);
    return description;
  };

  const startResendCooldown = () => {
    const now = Date.now();
    setClock(now);
    setResendAvailableAt(now + RESEND_COOLDOWN_MS);
  };

  const handleResendConfirmation = async () => {
    const target = (email.trim() || pendingEmail).trim().toLowerCase();
    if (!target) {
      setError('Enter your email address to request a new confirmation email.');
      return;
    }
    if (isSubmitting || resendSecondsLeft > 0) return;
    setError('');
    setOfferResend(false);
    setIsSubmitting(true);
    try {
      markPendingAuthFlow('signup', target);
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: target,
        options: { emailRedirectTo: getAuthRedirectUrl() },
      });
      if (error) throw error;
      setPendingEmail(target);
      setMode('confirm-email');
      startResendCooldown();
      showToast('If this address still needs confirmation, a new confirmation email is on its way.', 'info');
    } catch (err) {
      showAuthError(err, 'resend-confirmation');
      // From the sign-in or registration screen, keep the retry affordance
      // visible so a transient failure does not strand the user.
      if ((mode === 'login' || mode === 'signup') && target) {
        setPendingEmail(target);
        setOfferResend(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setOfferResend(false);
    const targetEmail = email.trim();
    if (mode !== 'recovery') {
      if (!targetEmail) {
        setError('Enter your email address.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
        setError('Enter a valid email address and try again.');
        return;
      }
    }
    if (mode === 'signup' && name.trim().length < 2) {
      setError('Enter your full name so farmers and investors know who they are working with.');
      return;
    }
    if ((mode === 'login' || mode === 'signup') && !password) {
      setError('Enter your password.');
      return;
    }
    if (mode === 'recovery') {
      if (password.length < 12) {
        setError('Use at least 12 characters, including upper-case, lower-case, and a number.');
        return;
      }
      if (password !== confirmationPassword) {
        setError('The passwords do not match.');
        return;
      }
      setIsSubmitting(true);
      try {
        // A valid password-recovery session is required before the password
        // can be updated. The one-time recovery code that Supabase issued via
        // the reset email (PKCE) is only good once — if it was already used,
        // expired, or never exchanged (e.g. the link opened somewhere the
        // exchange failed), updateUser would otherwise fail cryptically.
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (!session) {
          setError('This password reset link is no longer valid. Please request a new one below.');
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        await supabase.auth.signOut();
        clearPendingAuthFlow();
        setIsPasswordRecovery(false);
        setPassword('');
        setConfirmationPassword('');
        setMode('login');
        showToast('Your password has been updated. Please sign in with your new password.', 'success');
      } catch (err) {
        const message = err instanceof Error ? err.message.toLowerCase() : '';
        const code = (err as { code?: string })?.code || '';
        if (message.includes('failed to fetch') || message.includes('network')) {
          setError('Unable to reach the authentication service. Please try again.');
        } else if (code === 'over_request_rate_limit' || message.includes('rate limit') || message.includes('too many requests')) {
          setError('Too many attempts. Please wait about a minute before trying again.');
        } else if (
          message.includes('auth session missing') ||
          message.includes('session expired') ||
          message.includes('invalid claim') ||
          message.includes('recovery token') ||
          message.includes('expired') ||
          message.includes('jwt')
        ) {
          setError('This password reset link is no longer valid. It may have expired or already been used. Please request a new one below.');
        } else {
          setError('We could not update your password. Please request a new reset link and try again.');
        }
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (mode === 'reset') {
      if (!email.trim()) {
        setError('Enter your email address to reset your password.');
        return;
      }
      setIsSubmitting(true);
      const target = email.trim().toLowerCase();
      try {
        markPendingAuthFlow('recovery', target);
        const { error } = await supabase.auth.resetPasswordForEmail(target, {
          redirectTo: getAuthRedirectUrl(),
        });
        if (error) throw error;
        showToast('Check your email for a password reset link.', 'success');
        setMode('login');
      } catch (err) {
        // No recovery email is in flight, so do not let this marker
        // misclassify a later sign-up confirmation callback.
        clearPendingAuthFlow();
        showAuthError(err, 'reset-password');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    if (mode === 'signup' && password.length < 12) {
      setError('Use at least 12 characters, including upper-case, lower-case, and a number.'); return;
    }
    setIsSubmitting(true);
    try {
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        if (!data.session) throw new Error('No active session was returned. Please try again.');
        clearPendingAuthFlow();
        setPassword('');
        setOfferResend(false);
        showToast('Signed in securely.', 'success');
        setIsAuthModalOpen(false);
        return;
      }

      const registrationRole = role === 'farmer' ? 'farmer' : 'investor';
      const target = email.trim().toLowerCase();
      const fullName = name.trim();

      // Remember the flow before Supabase redirects the user back. PKCE
      // callbacks only carry `?code=...`, so this is how the app knows an
      // incoming code is a signup confirmation rather than a recovery link.
      markPendingAuthFlow('signup', target);

      const result = await registerAccount(
        (credentials) => supabase.auth.signUp(credentials),
        {
          email: target,
          password,
          fullName,
          role: registrationRole,
          redirectUrl: getAuthRedirectUrl(),
        },
      );

      // Supabase hides duplicate registrations behind a fake user with no
      // identities. Do not show a false "check your email" success state.
      if (result.status === 'duplicate') {
        clearPendingAuthFlow();
        setPendingEmail(target);
        setMode('login');
        setOfferResend(false);
        setPassword('');
        setError('An account already exists for this email. Sign in with your password, or use "Forgot password?" if you need to reset it.');
        return;
      }

      setPassword('');
      if (result.status === 'confirm-email') {
        setPendingEmail(target);
        setMode('confirm-email');
        setOfferResend(false);
        startResendCooldown();
        showToast('Check your email to confirm your address and finish creating your account.', 'info');
        return;
      }

      clearPendingAuthFlow();
      setOfferResend(false);
      showToast(`Welcome to Mundivo, ${fullName}.`, 'success');
      setIsAuthModalOpen(false);
    } catch (err) {
      const action: AuthAction = mode === 'login' ? 'login' : 'signup';
      const description = showAuthError(err, action);
      if (description.canResendConfirmation) {
        // A mailer failure commonly happens after Supabase has created the
        // unconfirmed user, so keep a resend path available right here.
        setPendingEmail(email.trim().toLowerCase());
      } else if (action === 'signup') {
        clearPendingAuthFlow();
      }
    } finally { setIsSubmitting(false); }
  };

  const roleCard = (value: AuthRole, label: string, copy: string, Icon: typeof Sprout) => (
    <button type="button" onClick={() => setRole(value)} className={`text-left rounded-xl border p-3 transition ${role === value ? 'border-[#1B3C2B] bg-[#EFEADF] ring-1 ring-[#1B3C2B]' : 'border-stone-200 hover:border-stone-300'}`}>
      <Icon size={18} className="text-[#1B3C2B] mb-1" /><span className="block text-xs font-black text-stone-800">{label}</span><span className="block text-[10px] text-stone-500 mt-0.5">{copy}</span>
    </button>
  );

  return (
    <div className="ui-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="ui-modal-panel my-auto grid w-full max-w-4xl overflow-hidden md:grid-cols-[.92fr_1.08fr]">
        <aside className="hidden md:flex relative min-h-[560px] bg-[#1B3C2B] overflow-hidden p-9 text-white flex-col justify-between">
          <img src="/images/demo/farms/zimbabwe-maize-irrigation-hero.webp" alt="Zimbabwean farmers tending an irrigated maize crop" className="absolute inset-0 h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0D1C13]/75 via-[#1B3C2B]/35 to-[#0D1C13]/90" />
          <div className="relative flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 p-1.5 shadow-sm backdrop-blur-md">
              <img src="/mundivo-symbol.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="font-display text-xl font-semibold">MUNDIVO</span>
          </div>
          <div className="relative space-y-4"><span className="inline-flex rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest">Zimbabwean agriculture, trusted globally</span><h2 className="font-display text-4xl font-medium leading-[1.1]">Built for the people growing Zimbabwe’s future.</h2><p className="text-sm text-white/85 leading-relaxed">Role-specific workspaces, verification pathways, and clear investment records—designed for farm gates and global capital alike.</p></div>
          <div className="relative flex items-center gap-2 text-xs text-[#E5E0CE]"><ShieldCheck size={16} /> Passwords are protected on the server. Your session is private.</div>
        </aside>
        <div className="p-6 sm:p-9 relative">
          <button onClick={closeModal} aria-label="Close sign in" className="absolute right-5 top-5 p-2 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"><X size={20} /></button>
          <div className="mb-6 pr-8"><div className="md:hidden flex items-center gap-2 text-[#1B3C2B] mb-5"><img src="/mundivo-symbol.png" alt="" className="h-8 w-8 object-contain" /><span className="font-black">MUNDIVO</span></div><p className="text-[10px] uppercase tracking-[0.16em] font-black text-[#476A43] mb-2">Secure access</p><h3 id="auth-title" className="font-display text-3xl font-semibold text-[#1B3C2B]">{mode === 'login' ? 'Welcome back' : mode === 'reset' ? 'Reset your password' : mode === 'recovery' ? 'Set new password' : mode === 'confirm-email' ? 'Confirm your email' : 'Create your Mundivo account'}</h3><p className="mt-1 text-sm text-stone-600">{mode === 'reset' ? 'Enter your email and we will send you a secure password reset link.' : mode === 'recovery' ? 'Choose a new password for your Mundivo account.' : mode === 'confirm-email' ? 'One quick step to finish creating your account.' : mode === 'login' ? 'Sign in to open the workspace attached to your Mundivo account.' : 'Choose the workspace that matches how you participate in agriculture.'}</p></div>
          {mode !== 'recovery' && mode !== 'confirm-email' && <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 mb-5">{(['login', 'signup'] as const).map((item) => <button key={item} onClick={() => switchMode(item)} className={`rounded-lg py-2 text-xs font-black ${mode === item ? 'bg-white text-[#1B3C2B] shadow-sm' : 'text-stone-500'}`}>{item === 'login' ? 'Sign in' : 'Register'}</button>)}</div>}
          {mode === 'confirm-email' ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#6F8B5E]/40 bg-[#EFEADF] p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#1B3C2B] shadow-sm"><Mail size={20} /></div>
                <h4 className="mt-3 text-base font-black text-[#1B3C2B]">Check your inbox</h4>
                <p className="mt-1 text-sm text-stone-600">We sent a confirmation link to <strong className="font-black text-stone-800">{pendingEmail || email}</strong>. Open it to activate your Mundivo account.</p>
                <p className="mt-2 text-xs text-stone-500">It can take a minute to arrive. Check your spam folder if you do not see it.</p>
              </div>
              {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
              <button type="button" onClick={handleResendConfirmation} disabled={isSubmitting || resendSecondsLeft > 0} className="w-full rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] disabled:opacity-60 py-3 text-sm font-black text-white transition">
                {isSubmitting ? 'Sending…' : resendSecondsLeft > 0 ? `Resend confirmation email in ${resendSecondsLeft}s` : 'Resend confirmation email'}
              </button>
              <button type="button" onClick={() => switchMode('login')} className="w-full text-xs font-bold text-stone-500 hover:text-stone-700">Back to sign in</button>
            </div>
          ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Full name</label><div className="relative"><UserIcon size={16} className="absolute left-3 top-3 text-stone-400" /><input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Farai Nyoni" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B3C2B] focus:outline-none focus:ring-2 focus:ring-[#6F8B5E]/30" /></div></div>}
            {mode !== 'reset' && mode === 'signup' && <fieldset><legend className="block text-xs font-bold text-stone-700 mb-1.5">I am joining as</legend><div className="grid grid-cols-2 gap-3">{roleCard('farmer', 'Farmer', 'Manage farm opportunities', Sprout)}{roleCard('investor', 'Investor', 'Explore vetted farm ventures', TrendingUp)}</div></fieldset>}
            {mode === 'login' && <p className="rounded-xl bg-[#EFEADF] px-3 py-2 text-[11px] font-semibold text-stone-600">Your farmer, investor or administrator workspace is chosen from your Mundivo account.</p>}
            <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Email address</label><div className="relative"><Mail size={16} className="absolute left-3 top-3 text-stone-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B3C2B] focus:outline-none focus:ring-2 focus:ring-[#6F8B5E]/30" /></div></div>
            {mode !== 'reset' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">{mode === 'recovery' ? 'New password' : 'Password'}</label><div className="relative"><Lock size={16} className="absolute left-3 top-3 text-stone-400" /><input type={showPassword ? 'text' : 'password'} required minLength={mode === 'signup' || mode === 'recovery' ? 12 : 1} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'signup' || mode === 'recovery' ? '12+ characters, upper/lower case + number' : 'Your password'} className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-10 text-sm focus:border-[#1B3C2B] focus:outline-none focus:ring-2 focus:ring-[#6F8B5E]/30" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-stone-400">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{(mode === 'signup' || mode === 'recovery') && <p className="mt-1.5 text-[10px] text-stone-500">Use 12+ characters with upper-case, lower-case, and a number.</p>}</div>}
            {mode === 'recovery' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Confirm new password</label><div className="relative"><Lock size={16} className="absolute left-3 top-3 text-stone-400" /><input type="password" required minLength={12} maxLength={128} value={confirmationPassword} onChange={(e) => setConfirmationPassword(e.target.value)} autoComplete="new-password" placeholder="Re-enter your new password" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B3C2B] focus:outline-none focus:ring-2 focus:ring-[#6F8B5E]/30" /></div></div>}
            {mode === 'login' && <div className="flex flex-wrap items-center justify-between gap-2"><button type="button" onClick={() => switchMode('reset')} className="text-xs font-bold text-[#1B3C2B] hover:text-[#142E21]">Forgot password?</button><button type="button" onClick={handleResendConfirmation} disabled={isSubmitting || resendSecondsLeft > 0} className="text-xs font-bold text-stone-500 hover:text-stone-700 disabled:opacity-60">{resendSecondsLeft > 0 ? `Resend confirmation in ${resendSecondsLeft}s` : 'Resend confirmation email'}</button></div>}
            {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
            {mode === 'signup' && offerResend && <button type="button" onClick={handleResendConfirmation} disabled={isSubmitting || resendSecondsLeft > 0} className="text-xs font-bold text-[#1B3C2B] underline underline-offset-2 hover:text-[#142E21] disabled:opacity-60">{resendSecondsLeft > 0 ? `Resend confirmation email in ${resendSecondsLeft}s` : 'Resend confirmation email'}</button>}
            <button disabled={isSubmitting} type="submit" className="w-full rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] disabled:opacity-60 py-3 text-sm font-black text-white transition">{isSubmitting ? 'Please wait…' : mode === 'reset' ? 'Send reset link' : mode === 'recovery' ? 'Update password' : mode === 'login' ? 'Sign in' : `Create ${role} account`}</button>
            {mode === 'reset' && <button type="button" onClick={() => switchMode('login')} className="w-full text-xs font-bold text-stone-500 hover:text-stone-700">Back to sign in</button>}
            {mode === 'recovery' && <button type="button" onClick={() => switchMode('reset')} className="w-full text-xs font-bold text-stone-500 hover:text-stone-700">Request a new reset link</button>}
          </form>
          )}
          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-stone-500"><ShieldCheck size={14} className="text-[#476A43]" /> Secure authentication and private sessions.</p>
        </div>
      </div>
    </div>
  );
};
