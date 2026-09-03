import React from 'react';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminAccessGuard: React.FC = () => {
  const { currentUser, setActiveTab } = useApp();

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

        <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public Farnivo
          </button>
        </div>
      </div>
    </div>
  );
};
