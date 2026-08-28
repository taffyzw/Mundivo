import React, { useState } from 'react';
import { ShieldAlert, KeyRound, ArrowLeft, ShieldCheck, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminAccessGuard: React.FC = () => {
  const { currentUser, switchUserRole, setActiveTab } = useApp();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Demo admin access key: 1234 or clicking the Switch button
    if (pin === '1234' || pin === 'admin' || pin === '') {
      switchUserRole('admin');
      setActiveTab('admin');
    } else {
      setError('Invalid administrative authorization PIN. Use demo PIN "1234" or switch role below.');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden p-8 text-center animate-fadeIn">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold uppercase tracking-wider mb-2">
          <Lock className="w-3.5 h-3.5" />
          Restricted Zone
        </span>

        <h2 className="text-2xl font-black text-slate-900 mb-2">
          Administrator Access Required
        </h2>

        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          You are currently signed in as <span className="font-semibold text-slate-800">{currentUser.name}</span> ({currentUser.role}). 
          Administrative privileges are required to view audit trails, verify land titles, and moderate transactions.
        </p>

        <form onSubmit={handleAdminLogin} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Admin PIN / Security Key (Demo: 1234)
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={pin}
                onChange={e => {
                  setPin(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Enter PIN 1234"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
              />
            </div>
            {error && <p className="text-xs text-rose-600 font-medium mt-1.5">{error}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            Authenticate as Super Admin
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              switchUserRole('admin');
              setActiveTab('admin');
            }}
            className="text-xs text-emerald-700 font-semibold hover:underline"
          >
            Quick Switch to Demo Super Admin (Tafadzwa Chiwara)
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public FarmVest
          </button>
        </div>
      </div>
    </div>
  );
};
