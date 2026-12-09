import React from 'react';
import {
  X,
  MapPin,
  DollarSign,
  Award,
  CheckCircle2,
  MessageSquare,
  Heart,
  Building,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const InvestorDetailModal: React.FC = () => {
  const {
    selectedInvestor,
    setSelectedInvestor,
    handleInvestorSwipe,
    setActiveThreadId,
    setActiveTab,
    showToast,
  } = useApp();

  if (!selectedInvestor) return null;

  const investor = selectedInvestor;

  const handleLike = () => {
    handleInvestorSwipe('like', investor);
    setSelectedInvestor(null);
  };

  const handleStartChat = () => {
    setActiveThreadId(`match_${investor.userId}`);
    setActiveTab('messages');
    setSelectedInvestor(null);
    showToast(`Started conversation with ${investor.name}`, 'success');
  };

  return (
    <div
      id="investor-detail-modal-overlay"
      className="ui-modal-overlay"
    >
      <div
        id="investor-detail-card"
        className="ui-modal-panel relative my-4 flex w-full max-w-lg flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button
          id="close-investor-modal-btn"
          onClick={() => setSelectedInvestor(null)}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors shadow-md"
        >
          <X size={18} />
        </button>

        {/* Hero Header with Avatar */}
        <div className="relative flex h-44 items-end bg-[var(--sidebar-active)] p-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={investor.avatar}
                alt={investor.name}
                className="w-20 h-20 rounded-2xl object-cover border-3 border-white shadow-lg bg-stone-100"
              />
              {investor.verified && (
                <span className="absolute -bottom-1 -right-1 p-1 bg-[var(--primary)] text-[var(--on-primary)] rounded-full shadow-xs">
                  <CheckCircle2 size={14} />
                </span>
              )}
            </div>
            <div className="text-white">
              <h2 className="text-xl font-bold flex items-center gap-2 text-white">
                {investor.name}
                {investor.demoData && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/20 text-[#E5B4A4] border border-[#B65C45]/40 uppercase tracking-wider drop-shadow-md">
                    DEMO
                  </span>
                )}
                {investor.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <ShieldCheck size={12} className="shrink-0" />
                    Verified Investor
                  </span>
                )}
              </h2>
              {investor.firmName && (
                <p className="text-xs text-white/80 font-medium flex items-center gap-1.5 mt-0.5">
                  <Building size={13} className="text-[#E5E0CE]" />
                  <span>{investor.firmName}</span>
                </p>
              )}
              <p className="text-xs text-white/75 flex items-center gap-1 mt-1">
                <MapPin size={13} className="text-[#E5C08F]" />
                <span>{investor.location}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh]">
          {/* Key Quick Facts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-[var(--surface-muted)] rounded-2xl border border-[var(--border)]">
              <span className="text-[11px] font-bold text-[var(--text-faint)] uppercase tracking-wider block">
                Investment Range
              </span>
              <p className="text-base font-extrabold text-[var(--heading)] mt-0.5 flex items-center gap-1">
                <DollarSign size={16} className="text-[var(--sage)] -ml-1 shrink-0" />
                {investor.investmentRange}
              </p>
            </div>

            <div className="p-3.5 bg-[var(--surface-muted)] rounded-2xl border border-[var(--border)]">
              <span className="text-[11px] font-bold text-[var(--text-faint)] uppercase tracking-wider block">
                Agri Experience
              </span>
              <p className="text-base font-extrabold text-[var(--heading)] mt-0.5 flex items-center gap-1">
                <Award size={16} className="text-[var(--accent)] shrink-0" />
                {investor.experienceYears || 5}+ Years
              </p>
            </div>
          </div>

          {/* About / Bio */}
          <div>
            <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
              About the Investor
            </h3>
            <p className="text-sm text-[var(--text)] leading-relaxed bg-[var(--surface-muted)] p-4 rounded-2xl border border-[var(--border-subtle)]">
              {investor.description}
            </p>
          </div>

          {/* Target Farming Sectors */}
          <div>
            <h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
              Preferred Sectors
            </h3>
            <div className="flex flex-wrap gap-2">
              {(investor.preferredSectors && investor.preferredSectors.length > 0
                ? investor.preferredSectors
                : [investor.category]
              ).map((sec, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-xl bg-[var(--surface-strong)] text-[var(--heading)] font-semibold text-xs border border-[var(--border-strong)]"
                >
                  🌱 {sec}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-4 bg-[var(--surface-muted)] border-t border-[var(--border)] flex items-center gap-3">
          <button
            id="investor-modal-like-btn"
            onClick={handleLike}
            className="flex-1 py-3 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--on-primary)] font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-98"
          >
            <Heart size={18} className="fill-current" />
            <span>Connect / Like ❤️</span>
          </button>

          <button
            id="investor-modal-chat-btn"
            onClick={handleStartChat}
            className="py-3 px-4 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--heading)] font-bold text-sm border border-[var(--border-strong)] flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare size={17} />
            <span>Message</span>
          </button>
        </div>
      </div>
    </div>
  );
};
