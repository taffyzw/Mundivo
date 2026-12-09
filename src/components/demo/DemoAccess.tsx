import React from 'react';
import { useApp } from '../../context/AppContext';
import { Shield, Mail, Lock, Info, LogIn } from 'lucide-react';

/**
 * MUNDIVO Demo Testing access section.
 *
 * Rendered ONLY when VITE_DEMO_LOGIN_ENABLED === 'true'. This flag is
 * intentionally off by default so demo access is never exposed on production
 * unless an operator explicitly enables it after provisioning demo accounts.
 *
 * No demo emails or passwords are stored here. Credentials are issued
 * securely out of band (see scripts/provision-demo-accounts.ts and
 * supabase/demo-accounts-provision.sql). The component opens the existing
 * AuthModal so the user enters credentials through the normal Supabase Auth
 * flow; roles are resolved from public.profiles by the existing trusted
 * role-management mechanism, never chosen by the user.
 */
export const DemoAccess: React.FC = () => {
  const { setIsAuthModalOpen } = useApp();

  const enabled =
    typeof import.meta.env?.VITE_DEMO_LOGIN_ENABLED === 'string'
      ? import.meta.env.VITE_DEMO_LOGIN_ENABLED.toLowerCase() === 'true'
      : false;

  if (!enabled) return null;

  const openLogin = () => {
    setIsAuthModalOpen(true);
  };

  return (
    <section
      id="demo-access"
      aria-label="Mundivo demo testing accounts"
      className="mx-auto flex max-w-[1500px] flex-col items-center gap-4 px-4 py-8 sm:px-6 lg:px-8 md:pl-[264px]"
    >
      <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#C49A6C]/50 bg-[#F7F4EB]/40 px-4 py-3">
        <div className="flex items-center gap-2 text-[10px] font-black text-[#B65C45] uppercase tracking-wider">
          <Shield size={14} />
          <span>DEMO DATA — TESTING ONLY</span>
        </div>
        <p className="text-[11px] text-[#B65C45]">
          Isolated demo workspace — not connected to production accounts or listings.
        </p>
      </div>

      <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
        <p className="text-sm font-bold text-[#1B3C2B]">MUNDIVO Demo Testing</p>
        <p className="text-xs text-stone-600">
          Sign in with credentials issued securely by your platform administrator.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 w-full sm:max-w-md">
        <button
          type="button"
          onClick={openLogin}
          aria-label="Enter Admin Demo"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1B3C2B] bg-[#1B3C2B] px-5 py-3 text-sm font-black text-white hover:bg-[#142E21] transition sm:w-auto"
        >
          <LogIn size={16} /> Enter Admin Demo
        </button>
        <button
          type="button"
          onClick={openLogin}
          aria-label="Enter Farmer Demo"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1B3C2B] bg-[#1B3C2B] px-5 py-3 text-sm font-black text-white hover:bg-[#142E21] transition sm:w-auto"
        >
          <LogIn size={16} /> Enter Farmer Demo
        </button>
        <button
          type="button"
          onClick={openLogin}
          aria-label="Enter Investor Demo"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1B3C2B] bg-[#1B3C2B] px-5 py-3 text-sm font-black text-white hover:bg-[#142E21] transition sm:w-auto"
        >
          <LogIn size={16} /> Enter Investor Demo
        </button>
      </div>

      <div className="flex w-full flex-col items-center gap-1 sm:gap-2 sm:flex-row sm:justify-between">
        <p className="text-[10px] text-stone-500 leading-relaxed">
          Demo accounts use the same Supabase authentication as real accounts.
          Administrator, farmer and investor roles are assigned by the platform
          — users cannot choose or elevate their own role.
        </p>
        <p className="text-[10px] text-stone-500">
          Demo credentials are never stored in frontend code. Contact your
          platform administrator to obtain them securely.
        </p>
      </div>

      <Info size={16} className="text-stone-400" aria-hidden="true" />
    </section>
  );
};
