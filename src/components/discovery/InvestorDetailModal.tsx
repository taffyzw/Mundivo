import React from 'react';
import {
  X,
  MapPin,
  DollarSign,
  Briefcase,
  Award,
  CheckCircle2,
  MessageSquare,
  Heart,
  Building,
  Calendar,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VerificationBadge } from '../common/VerificationBadge';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto"
    >
      <div
        id="investor-detail-card"
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-4 flex flex-col animate-in fade-in zoom-in-95 duration-200"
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
        <div className="relative h-44 bg-gradient-to-br from-[#1B4332] to-[#2D6A4F] p-6 flex items-end">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src={investor.avatar}
                alt={investor.name}
                className="w-20 h-20 rounded-2xl object-cover border-3 border-white shadow-lg bg-stone-100"
              />
              {investor.verified && (
                <span className="absolute -bottom-1 -right-1 p-1 bg-[#1B4332] text-[#E9EDC9] rounded-full shadow-xs">
                  <CheckCircle2 size={14} />
                </span>
              )}
            </div>
            <div className="text-white">
              <h2 className="text-xl font-bold flex items-center gap-2">
                {investor.name}
                {investor.verified && <VerificationBadge type="verified_investor" size="sm" />}
              </h2>
              {investor.firmName && (
                <p className="text-xs text-stone-200 font-medium flex items-center gap-1.5 mt-0.5">
                  <Building size={13} className="text-[#E9EDC9]" />
                  <span>{investor.firmName}</span>
                </p>
              )}
              <p className="text-xs text-emerald-100/90 flex items-center gap-1 mt-1">
                <MapPin size={13} className="text-[#D4A373]" />
                <span>{investor.location}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[60vh]">
          {/* Key Quick Facts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 bg-[#F8F9F4] rounded-2xl border border-stone-200/80">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                Investment Range
              </span>
              <p className="text-base font-extrabold text-[#1B4332] mt-0.5 flex items-center gap-1">
                <DollarSign size={16} className="text-emerald-700 -ml-1 shrink-0" />
                {investor.investmentRange}
              </p>
            </div>

            <div className="p-3.5 bg-[#F8F9F4] rounded-2xl border border-stone-200/80">
              <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
                Agri Experience
              </span>
              <p className="text-base font-extrabold text-[#1B4332] mt-0.5 flex items-center gap-1">
                <Award size={16} className="text-[#D4A373] shrink-0" />
                {investor.experienceYears || 5}+ Years
              </p>
            </div>
          </div>

          {/* About / Bio */}
          <div>
            <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider mb-2">
              About the Investor
            </h3>
            <p className="text-sm text-stone-700 leading-relaxed bg-stone-50 p-4 rounded-2xl border border-stone-200/60">
              {investor.description}
            </p>
          </div>

          {/* Target Farming Sectors */}
          <div>
            <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider mb-2">
              Preferred Sectors
            </h3>
            <div className="flex flex-wrap gap-2">
              {(investor.preferredSectors && investor.preferredSectors.length > 0
                ? investor.preferredSectors
                : [investor.category]
              ).map((sec, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-xl bg-[#E9EDC9]/60 text-[#1B4332] font-semibold text-xs border border-[#81B29A]/40"
                >
                  🌱 {sec}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center gap-3">
          <button
            id="investor-modal-like-btn"
            onClick={handleLike}
            className="flex-1 py-3 px-4 rounded-xl bg-[#1B4332] hover:bg-[#153427] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-transform active:scale-98"
          >
            <Heart size={18} className="fill-white" />
            <span>Connect / Like ❤️</span>
          </button>

          <button
            id="investor-modal-chat-btn"
            onClick={handleStartChat}
            className="py-3 px-4 rounded-xl bg-white hover:bg-stone-100 text-[#1B4332] font-bold text-sm border border-stone-300 flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare size={17} />
            <span>Message</span>
          </button>
        </div>
      </div>
    </div>
  );
};
