import React, { useEffect, useState } from 'react';
import { X, Lock, Mail, User as UserIcon, ShieldCheck, Sprout, TrendingUp, Eye, EyeOff, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';
import { supabase } from '../../lib/supabase';

type AuthRole = Extract<UserRole, 'farmer' | 'investor' | 'admin'>;

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, setIsAuthModalOpen, showToast, isPasswordRecovery, setIsPasswordRecovery } = useApp();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset' | 'recovery'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmationPassword, setConfirmationPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<AuthRole>('farmer');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('recovery');
      setError('');
      setPassword('');
      setConfirmationPassword('');
    }
  }, [isPasswordRecovery]);

  if (!isAuthModalOpen && !isPasswordRecovery) return null;

  const switchMode = (next: 'login' | 'signup' | 'reset' | 'recovery') => {
    setMode(next); setError(''); setPassword(''); setConfirmationPassword('');
    if (next === 'signup' && role === 'admin') setRole('farmer');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault(); setError('');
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
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        showToast('Check your email for a password reset link.', 'success');
        setMode('login');
      } catch (err) {
        const authError = err as { message?: string; code?: string; status?: number };
        const message = (authError.message || '').toLowerCase();
        const code = authError.code || '';
        const status = authError.status || 0;
        console.error('Password reset request failed:', {
          message: authError.message || 'Unknown error',
          code: code || 'unknown',
          status: status || undefined,
        });
        if (message.includes('failed to fetch') || message.includes('network')) {
          setError('Unable to reach the authentication service. Please try again.');
        } else if (status === 429 || code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
          setError('Too many reset requests sent. Please wait about a minute before trying again.');
        } else if (status === 403 || code === 'email_address_not_authorized') {
          setError('Password reset email delivery is not enabled for this address yet. Please contact Mundivo support.');
        } else if (code === 'user_not_found' || message.includes('user not found') || message.includes('email not found')) {
          setError('No Mundivo account is registered for this email address.');
        } else {
          setError('We could not send a password reset email. Please try again.');
        }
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
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.session) throw new Error('No active session was returned. Please try again.');
        showToast('Signed in securely.', 'success');
      } else {
        const registrationRole = role === 'admin' ? 'farmer' : role;
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { first_name: name.trim(), role: registrationRole },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        if (!data.session) {
          setPassword('');
          showToast('Account created. Check your email and confirm your account before signing in.', 'info');
          return;
        }
        showToast(`Welcome to Mundivo, ${name.trim()}.`, 'success');
      }
      setPassword(''); setIsAuthModalOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message.toLowerCase() : '';
      if (message.includes('invalid login credentials')) {
        setError('Email or password is incorrect.');
      } else if (message.includes('already registered') || message.includes('user already registered')) {
        setError('An account already exists for this email. Please sign in.');
      } else if (message.includes('email not confirmed')) {
        setError('Please confirm your email address before signing in.');
      } else if (message.includes('failed to fetch') || message.includes('network')) {
        setError('Unable to reach the authentication service. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'We could not complete your request.');
      }
    } finally { setIsSubmitting(false); }
  };

  const roleCard = (value: AuthRole, label: string, copy: string, Icon: typeof Sprout) => (
    <button type="button" onClick={() => setRole(value)} className={`text-left rounded-xl border p-3 transition ${role === value ? 'border-[#1B4332] bg-[#F1F3EC] ring-1 ring-[#1B4332]' : 'border-stone-200 hover:border-stone-300'}`}>
      <Icon size={18} className="text-[#1B4332] mb-1" /><span className="block text-xs font-black text-stone-800">{label}</span><span className="block text-[10px] text-stone-500 mt-0.5">{copy}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto p-4 bg-[#10261c]/75 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <div className="w-full max-w-4xl my-auto bg-white rounded-[28px] shadow-2xl overflow-hidden grid md:grid-cols-[.92fr_1.08fr]">
        <aside className="hidden md:flex relative min-h-[560px] bg-[#1B4332] overflow-hidden p-9 text-white flex-col justify-between">
          <img src="/images/demo/farms/zimbabwe-maize-irrigation-hero.webp" alt="Zimbabwean farmers tending an irrigated maize crop" className="absolute inset-0 h-full w-full object-cover opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#10261c]/75 via-[#1B4332]/35 to-[#10261c]/90" />
          <div className="relative flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm">
              <img src="/mundivo-symbol.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="font-black text-lg">MUNDIVO</span>
          </div>
          <div className="relative space-y-4"><span className="inline-flex rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[10px] font-black uppercase tracking-widest">Zimbabwean agriculture, trusted globally</span><h2 className="text-3xl font-black leading-tight">Built for the people growing Zimbabwe’s future.</h2><p className="text-sm text-white/85 leading-relaxed">Role-specific workspaces, verification pathways, and clear investment records—designed for farm gates and global capital alike.</p></div>
          <div className="relative flex items-center gap-2 text-xs text-[#E9EDC9]"><ShieldCheck size={16} /> Passwords are protected on the server. Your session is private.</div>
        </aside>
        <div className="p-6 sm:p-9 relative">
          <button onClick={() => setIsAuthModalOpen(false)} aria-label="Close sign in" className="absolute right-5 top-5 p-2 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-700"><X size={20} /></button>
          <div className="mb-6 pr-8"><div className="md:hidden flex items-center gap-2 text-[#1B4332] mb-5"><img src="/mundivo-symbol.png" alt="" className="h-8 w-8 object-contain" /><span className="font-black">MUNDIVO</span></div><p className="text-[10px] uppercase tracking-[0.16em] font-black text-[#718355] mb-2">Secure access</p><h3 id="auth-title" className="text-2xl font-black text-[#1B4332]">{mode === 'login' ? 'Welcome back' : mode === 'reset' ? 'Reset your password' : mode === 'recovery' ? 'Set new password' : 'Create your Mundivo account'}</h3><p className="mt-1 text-sm text-stone-600">{mode === 'reset' ? 'Enter your email and we will send you a secure password reset link.' : mode === 'recovery' ? 'Choose a new password for your Mundivo account.' : 'Choose the workspace that matches how you participate in agriculture.'}</p></div>
          {mode !== 'recovery' && <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 mb-5">{(['login', 'signup'] as const).map((item) => <button key={item} onClick={() => switchMode(item)} className={`rounded-lg py-2 text-xs font-black ${mode === item ? 'bg-white text-[#1B4332] shadow-sm' : 'text-stone-500'}`}>{item === 'login' ? 'Sign in' : 'Register'}</button>)}</div>}
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {mode === 'signup' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Full name</label><div className="relative"><UserIcon size={16} className="absolute left-3 top-3 text-stone-400" /><input required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Farai Nyoni" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#81B29A]/30" /></div></div>}
            {mode !== 'reset' && <fieldset><legend className="block text-xs font-bold text-stone-700 mb-1.5">{mode === 'login' ? 'Sign in to' : 'I am joining as'}</legend><div className={`grid gap-3 ${mode === 'login' ? 'grid-cols-3' : 'grid-cols-2'}`}>{roleCard('farmer', 'Farmer', 'Manage farm opportunities', Sprout)}{roleCard('investor', 'Investor', 'Explore vetted farm ventures', TrendingUp)}{mode === 'login' && roleCard('admin', 'Admin', 'Authorized operators only', Shield)}</div></fieldset>}
            <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Email address</label><div className="relative"><Mail size={16} className="absolute left-3 top-3 text-stone-400" /><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#81B29A]/30" /></div></div>
            {mode !== 'reset' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">{mode === 'recovery' ? 'New password' : 'Password'}</label><div className="relative"><Lock size={16} className="absolute left-3 top-3 text-stone-400" /><input type={showPassword ? 'text' : 'password'} required minLength={mode === 'signup' || mode === 'recovery' ? 12 : 1} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder={mode === 'signup' || mode === 'recovery' ? '12+ characters, upper/lower case + number' : 'Your password'} className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-10 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#81B29A]/30" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-2.5 text-stone-400">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>{(mode === 'signup' || mode === 'recovery') && <p className="mt-1.5 text-[10px] text-stone-500">Use 12+ characters with upper-case, lower-case, and a number.</p>}</div>}
            {mode === 'recovery' && <div><label className="block text-xs font-bold text-stone-700 mb-1.5">Confirm new password</label><div className="relative"><Lock size={16} className="absolute left-3 top-3 text-stone-400" /><input type="password" required minLength={12} maxLength={128} value={confirmationPassword} onChange={(e) => setConfirmationPassword(e.target.value)} autoComplete="new-password" placeholder="Re-enter your new password" className="w-full rounded-xl border border-stone-300 py-2.5 pl-9 pr-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#81B29A]/30" /></div></div>}
            {mode === 'login' && <button type="button" onClick={() => switchMode('reset')} className="text-xs font-bold text-[#1B4332] hover:text-[#143526]">Forgot password?</button>}
            {error && <p role="alert" className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
            <button disabled={isSubmitting} type="submit" className="w-full rounded-xl bg-[#1B4332] hover:bg-[#143526] disabled:opacity-60 py-3 text-sm font-black text-white transition">{isSubmitting ? 'Please wait…' : mode === 'reset' ? 'Send reset link' : mode === 'recovery' ? 'Update password' : mode === 'login' ? `Sign in as ${role}` : `Create ${role} account`}</button>
            {mode === 'reset' && <button type="button" onClick={() => switchMode('login')} className="w-full text-xs font-bold text-stone-500 hover:text-stone-700">Back to sign in</button>}
            {mode === 'recovery' && <button type="button" onClick={() => switchMode('reset')} className="w-full text-xs font-bold text-stone-500 hover:text-stone-700">Request a new reset link</button>}
          </form>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-stone-500"><ShieldCheck size={14} className="text-[#718355]" /> Secure authentication and private sessions.</p>
        </div>
      </div>
    </div>
  );
};
