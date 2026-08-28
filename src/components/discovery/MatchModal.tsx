import React, { useEffect } from 'react';
import { Sparkles, MessageSquare, ArrowRight, Heart, X, CheckCircle2, UserCheck } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';

export const MatchModal: React.FC = () => {
  const {
    currentMatchModal,
    setCurrentMatchModal,
    setActiveTab,
    setActiveThreadId,
    setSelectedOpportunity,
    setSelectedInvestor,
    opportunities,
    investorCards,
    currentRole,
  } = useApp();

  useEffect(() => {
    if (currentMatchModal) {
      try {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#1B4332', '#81B29A', '#D4A373', '#E07A5F'],
        });
      } catch (err) {
        // Safe fallback
      }
    }
  }, [currentMatchModal]);

  if (!currentMatchModal) return null;

  const handleStartChat = () => {
    setActiveThreadId(currentMatchModal.id);
    setActiveTab('messages');
    setCurrentMatchModal(null);
  };

  const handleViewProfile = () => {
    if (currentRole === 'farmer') {
      // Find matching investor card
      const invCard = investorCards.find(
        (c) => c.userId === currentMatchModal.investorId || c.name === currentMatchModal.investorName
      );
      if (invCard) {
        setSelectedInvestor(invCard);
      } else {
        // Create fallback card
        setSelectedInvestor({
          id: `inv_${currentMatchModal.investorId}`,
          userId: currentMatchModal.investorId,
          name: currentMatchModal.investorName,
          firmName: currentMatchModal.farmName,
          avatar: currentMatchModal.investorAvatar,
          location: 'Zimbabwe',
          category: 'Agribusiness Financing',
          investmentRange: '$5,000 – $50,000',
          minInvestment: 5000,
          maxInvestment: 50000,
          description: 'Verified agricultural investor interested in scaling productive farms.',
          verified: true,
        });
      }
    } else {
      // Find matching farm opportunity
      const opp = opportunities.find((o) => o.id === currentMatchModal.opportunityId);
      if (opp) {
        setSelectedOpportunity(opp);
      }
    }
    setCurrentMatchModal(null);
  };

  const otherPersonName = currentRole === 'farmer' ? currentMatchModal.investorName : currentMatchModal.farmName;

  return (
    <div
      id="match-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div
        id="match-modal-card"
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden text-center p-6 sm:p-8 animate-in zoom-in-95 duration-200 border border-stone-200"
      >
        {/* Close button */}
        <button
          id="close-match-modal-btn"
          onClick={() => setCurrentMatchModal(null)}
          className="absolute top-4 right-4 p-2 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
        >
          <X size={20} />
        </button>

        {/* Match Header Tag */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E9EDC9] text-[#1B4332] text-xs font-bold uppercase tracking-wider mb-3 border border-[#81B29A]/40">
          <Sparkles size={14} className="text-[#D4A373] fill-[#D4A373]" />
          <span>Mutual Interest</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#1B4332] tracking-tight">
          🎉 It's a Match!
        </h2>

        <p className="text-sm text-stone-600 font-medium mt-2 max-w-xs mx-auto">
          You and <strong className="text-[#1B4332]">{otherPersonName}</strong> both expressed interest in partnering together!
        </p>

        {/* Avatars with Heart Center */}
        <div className="flex items-center justify-center gap-4 my-6">
          <div className="relative">
            <img
              src={currentMatchModal.farmerAvatar}
              alt={currentMatchModal.farmerName}
              className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover border-3 border-[#1B4332] shadow-md bg-stone-100"
            />
            <span className="absolute -bottom-1 -right-1 p-1 bg-[#1B4332] text-white rounded-full">
              <CheckCircle2 size={12} />
            </span>
          </div>

          <div className="w-11 h-11 rounded-full bg-[#E07A5F] text-white flex items-center justify-center shadow-md animate-pulse shrink-0">
            <Heart size={22} className="fill-white" />
          </div>

          <div className="relative">
            <img
              src={currentMatchModal.investorAvatar}
              alt={currentMatchModal.investorName}
              className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl object-cover border-3 border-[#D4A373] shadow-md bg-stone-100"
            />
            <span className="absolute -bottom-1 -right-1 p-1 bg-[#1B4332] text-white rounded-full">
              <CheckCircle2 size={12} />
            </span>
          </div>
        </div>

        {/* Simple Match Highlights */}
        <div className="p-3.5 bg-[#F8F9F4] rounded-2xl border border-stone-200 mb-6 text-left text-xs text-stone-700">
          <p className="font-bold text-[#1B4332] mb-1.5 flex items-center gap-1.5">
            <UserCheck size={14} className="text-emerald-700" />
            <span>Connection Confirmed</span>
          </p>
          <p className="text-stone-600 leading-snug">
            Both parties have been notified. You can now chat directly and review detailed profiles.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            id="start-chat-from-match-btn"
            onClick={handleStartChat}
            className="w-full py-3.5 px-4 rounded-xl bg-[#1B4332] hover:bg-[#153427] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-transform active:scale-98"
          >
            <MessageSquare size={18} />
            <span>Start Chat</span>
          </button>

          <button
            id="view-profile-from-match-btn"
            onClick={handleViewProfile}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-stone-100 text-[#1B4332] font-bold text-sm flex items-center justify-center gap-2 transition-colors border border-stone-300 shadow-xs"
          >
            <span>View Profile</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

