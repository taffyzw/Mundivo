import React, { useState } from 'react';
import {
  X,
  MapPin,
  Calendar,
  DollarSign,
  TrendingUp,
  Shield,
  FileText,
  CheckCircle2,
  Clock,
  MessageSquare,
  Bookmark,
  Share2,
  Flag,
  Sprout,
  Layers,
  Award,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyTextToClipboard } from '../../lib/clipboard';
import { VerificationBadge } from '../common/VerificationBadge';
import { InvestmentDisclaimer } from '../common/InvestmentDisclaimer';
import { InvestPledgeModal } from './InvestPledgeModal';

export const OpportunityDetailModal: React.FC = () => {
  const {
    selectedOpportunity,
    setSelectedOpportunity,
    setIsPledgeModalOpen,
    setActiveThreadId,
    setActiveTab,
    openReportModal,
    isAuthenticated,
    setIsAuthModalOpen,
    showToast,
  } = useApp();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<'overview' | 'financials' | 'plan' | 'documents'>('overview');
  const [isSaved, setIsSaved] = useState(false);
  const [isPledgeModalInternalOpen, setIsPledgeModalInternalOpen] = useState(false);

  if (!selectedOpportunity) return null;

  const opp = selectedOpportunity;
  const fundedPercent = opp.fundingRequired > 0
    ? Math.min(100, Math.round((opp.amountRaised / opp.fundingRequired) * 100))
    : 0;

  const handleMessageFarmer = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    // If a thread exists for this farmer or match, switch to it
    setActiveThreadId('match_1');
    setActiveTab('messages');
    setSelectedOpportunity(null);
  };

  const handleSaveToggle = () => {
    if (!isAuthenticated) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsSaved(!isSaved);
    showToast(isSaved ? 'Removed from saved opportunities' : 'Saved to your portfolio watchlist', 'info');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Mundivo: ${opp.farmName}`,
        text: `Check out ${opp.farmName}'s ${opp.category} investment opportunity on Mundivo.`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      void copyTextToClipboard(window.location.href).then((copied) => {
        showToast(
          copied ? 'Opportunity link copied to clipboard!' : 'Copy the opportunity link from your browser address bar.',
          copied ? 'success' : 'info',
        );
      });
    }
  };

  return (
    <>
      <div
        id="opportunity-detail-modal-overlay"
        className="ui-modal-overlay"
      >
        <div
          id="opportunity-detail-card"
          className="relative w-full max-w-3xl bg-white rounded-[32px] shadow-2xl border border-gray-200 overflow-hidden my-4 max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95 duration-200"
        >
          {/* Header Controls */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
            <button
              id="save-opportunity-btn"
              onClick={handleSaveToggle}
              className={`p-2 rounded-full backdrop-blur-md transition-colors shadow-md ${
                isSaved ? 'bg-[#C49A6C] text-white' : 'bg-white/80 text-stone-700 hover:bg-white'
              }`}
              title="Save opportunity"
            >
              <Bookmark size={18} className={isSaved ? 'fill-white' : ''} />
            </button>
            <button
              id="share-opportunity-btn"
              onClick={handleShare}
              className="p-2 rounded-full bg-white/80 backdrop-blur-md text-stone-700 hover:bg-white transition-colors shadow-md"
              title="Share"
            >
              <Share2 size={18} />
            </button>
            <button
              id="close-opp-modal-btn"
              onClick={() => setSelectedOpportunity(null)}
              className="p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors shadow-md"
            >
              <X size={20} />
            </button>
          </div>

          {/* Scrollable Content Container */}
          <div className="overflow-y-auto flex-1">
            {/* Image Gallery */}
            <div className="relative h-64 sm:h-80 w-full bg-stone-900">
              <img
                src={opp.images?.[activeImageIndex] || opp.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
                alt={opp.farmName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

              {/* Badges on Image */}
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {opp.verificationStatus === 'verified' && (
                      <>
                        <VerificationBadge type="verified_farm" size="sm" />
                        <VerificationBadge type="verified_farmer" size="sm" />
                      </>
                    )}
                    {opp.verificationStatus !== 'verified' && (
                      <span className="px-2.5 py-0.5 rounded-full border border-amber-200 bg-amber-50 text-[10px] font-black text-amber-800">
                        Farm verification pending
                      </span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#1B3C2B] text-xs font-black backdrop-blur-xs">
                      {opp.landTenure}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    {opp.farmName}
                    {opp.demoData && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/20 text-[#E5B4A4] border border-[#B65C45]/40 uppercase tracking-wider drop-shadow-md ml-2">
                        DEMO
                      </span>
                    )}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-200 font-medium flex items-center gap-1">
                    <MapPin size={14} className="text-[#6F8B5E] shrink-0" />
                    <span>{opp.location}</span>
                  </p>
                </div>
              </div>

              {/* Thumbnail Gallery indicators */}
              {opp.images.length > 1 && (
                <div className="absolute bottom-4 right-4 flex gap-1.5 z-10">
                  {opp.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-2.5 h-2.5 rounded-full transition-all ${
                        activeImageIndex === idx ? 'bg-[#E5E0CE] w-6' : 'bg-white/60 hover:bg-white'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Key Metrics Grid */}
            <div className="p-4 sm:p-6 bg-[#F7F2E7] border-b border-gray-200">
              {/* Progress Bar */}
              <div className="mb-5 space-y-2">
                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="text-2xl font-black text-[#1B3C2B]">${opp.amountRaised.toLocaleString()}</span>
                    <span className="text-xs text-stone-500 font-bold ml-1.5">
                      raised of ${opp.fundingRequired.toLocaleString()} target
                    </span>
                  </div>
                  <span className="text-xs font-black text-[#1B3C2B] bg-[#E5E0CE] border border-[#6F8B5E]/30 px-3 py-1 rounded-full">
                    {fundedPercent}% Funded
                  </span>
                </div>
                <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#1B3C2B] h-full rounded-full transition-all duration-500"
                    style={{ width: `${fundedPercent}%` }}
                  />
                </div>
              </div>

              {/* 4-Stat Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Projected Return</span>
                  <div className="flex items-center gap-1 mt-0.5 text-[#1B3C2B] font-black text-lg">
                    <TrendingUp size={16} />
                    <span>{opp.projectedReturnPercent}%</span>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Duration</span>
                  <div className="flex items-center gap-1 mt-0.5 text-stone-900 font-black text-lg">
                    <Clock size={16} className="text-stone-400" />
                    <span>{opp.expectedDurationMonths} Mo</span>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Risk Grade</span>
                  <div className="flex items-center gap-1 mt-0.5 text-[#B65C45] font-black text-lg">
                    <Shield size={16} />
                    <span>{opp.riskLevel}</span>
                  </div>
                </div>

                <div className="p-3.5 bg-white rounded-2xl border border-gray-200 shadow-2xs">
                  <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">Capacity Target</span>
                  <div className="flex items-center gap-1 mt-0.5 text-stone-900 font-black text-xs sm:text-sm line-clamp-1">
                    <Sprout size={16} className="text-[#6F8B5E] shrink-0" />
                    <span className="truncate">{opp.productionCapacity.split(' ')[0]} MT</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-gray-200 px-6 bg-white sticky top-0 z-10 gap-2">
              <button
                onClick={() => setActiveSection('overview')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-black border-b-2 transition-colors ${
                  activeSection === 'overview'
                    ? 'border-[#1B3C2B] text-[#1B3C2B]'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Overview & Story
              </button>
              <button
                onClick={() => setActiveSection('financials')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-black border-b-2 transition-colors ${
                  activeSection === 'financials'
                    ? 'border-[#1B3C2B] text-[#1B3C2B]'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Financial Breakdown
              </button>
              <button
                onClick={() => setActiveSection('plan')}
                className={`py-3.5 px-4 text-xs sm:text-sm font-black border-b-2 transition-colors ${
                  activeSection === 'plan'
                    ? 'border-[#1B3C2B] text-[#1B3C2B]'
                    : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                Production Plan & Milestones
              </button>
            </div>

            {/* Tab Contents */}
            <div className="p-5 sm:p-6 space-y-6">
              {activeSection === 'overview' && (
                <div className="space-y-5">
                  {/* Farmer Info Card */}
                  <div className="flex items-center gap-3.5 p-4 rounded-[24px] bg-[#E5E0CE]/40 border border-[#6F8B5E]/30">
                    <img
                      src={opp.farmerAvatar}
                      alt={opp.farmerName}
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-[#1B3C2B] shadow-xs"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-black text-[#1B3C2B] text-sm sm:text-base">{opp.farmerName}</h4>
                        {opp.demoData && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-[#B65C45]/10 text-[#B65C45] border border-[#B65C45]/30 uppercase tracking-wider">
                            DEMO
                          </span>
                        )}
                        {opp.verificationStatus === 'verified' && (
                          <VerificationBadge type="verified_farmer" size="sm" showLabel={false} />
                        )}
                      </div>
                      <p className="text-xs text-stone-600 font-medium">Lead Producer • {opp.farmName}</p>
                      <div className="flex items-center gap-2 text-xs font-bold text-[#1B3C2B] mt-1">
                        <span>Crops: {opp.crops.join(', ')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Purpose of Funding */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-stone-700 uppercase tracking-wider">
                      Funding Purpose & Target Use
                    </h4>
                    <p className="text-sm text-[#26332A] leading-relaxed bg-[#F7F2E7] p-4 rounded-2xl border border-gray-200 font-medium">
                      {opp.purpose}
                    </p>
                  </div>

                  {/* Farm Story */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-stone-700 uppercase tracking-wider">
                      Farm Background & Operations
                    </h4>
                    <p className="text-sm text-stone-700 leading-relaxed font-medium">
                      {opp.description}
                    </p>
                    <p className="text-sm text-stone-700 leading-relaxed font-medium">
                      {opp.farmStory}
                    </p>
                  </div>

                  {/* Agricultural Specs */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <div className="p-4 rounded-2xl bg-[#F7F2E7] border border-gray-200 text-xs space-y-1">
                      <span className="font-black text-[#1B3C2B] block">Expected Harvest & Cycle</span>
                      <span className="text-stone-600 font-medium">{opp.expectedHarvest}</span>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F7F2E7] border border-gray-200 text-xs space-y-1">
                      <span className="font-black text-[#1B3C2B] block">Production Output Target</span>
                      <span className="text-stone-600 font-medium">{opp.productionCapacity}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'financials' && (
                <div className="space-y-5">
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-stone-700 uppercase tracking-wider">
                      Use of Funds Itemized Budget
                    </h4>
                    <div className="divide-y divide-gray-200 border border-gray-200 rounded-2xl overflow-hidden bg-white">
                      {opp.financialBreakdown.map((item, index) => (
                        <div key={index} className="flex justify-between items-center p-3.5 text-xs sm:text-sm">
                          <span className="font-medium text-stone-800">{item.item}</span>
                          <span className="font-black text-[#1B3C2B]">${item.cost.toLocaleString()}</span>
                        </div>
                      ))}
                      <div className="flex justify-between items-center p-3.5 bg-[#F7F2E7] font-black text-sm text-[#1B3C2B]">
                        <span>Total Input Allocation</span>
                        <span>${opp.fundingRequired.toLocaleString()} USD</span>
                      </div>
                    </div>
                  </div>

                  {/* Returns Modeling Calculator */}
                  <div className="p-5 rounded-[24px] bg-[#1B3C2B] text-white space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-wider text-[#E5E0CE]">
                      Returns Simulation Example ($5,000 Pledge)
                    </h4>
                    <div className="grid grid-cols-3 gap-3 text-center pt-2">
                      <div className="p-3 rounded-2xl bg-white/10">
                        <span className="text-[11px] text-stone-300 block font-medium">Simulated Principal</span>
                        <span className="text-base font-black">$5,000</span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/10">
                        <span className="text-[11px] text-stone-300 block font-medium">Projected Gain</span>
                        <span className="text-base font-black text-[#E5E0CE]">
                          +${Math.round(5000 * (opp.projectedReturnPercent / 100))}
                        </span>
                      </div>
                      <div className="p-3 rounded-2xl bg-white/10">
                        <span className="text-[11px] text-stone-300 block font-medium">Gross Payout</span>
                        <span className="text-base font-black text-[#C49A6C]">
                          ${Math.round(5000 * (1 + opp.projectedReturnPercent / 100))}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'plan' && (
                <div className="space-y-6">
                  {/* Milestones Timeline */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-stone-700 uppercase tracking-wider">
                      Execution Milestones & Audit Timeline
                    </h4>
                    <div className="space-y-2.5">
                      {opp.milestones.map((milestone, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-4 rounded-2xl border border-gray-200 bg-[#F7F2E7]"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black ${
                                milestone.completed
                                  ? 'bg-[#1B3C2B] text-white'
                                  : 'bg-stone-300 text-stone-700'
                              }`}
                            >
                              {milestone.completed ? <CheckCircle2 size={14} /> : idx + 1}
                            </div>
                            <span className="text-xs sm:text-sm font-bold text-[#26332A]">
                              {milestone.title}
                            </span>
                          </div>
                          <span
                            className={`text-xs font-black px-3 py-1 rounded-full ${
                              milestone.completed
                                ? 'bg-[#E5E0CE] text-[#1B3C2B] border border-[#6F8B5E]/30'
                                : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            {milestone.timeline}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Production Steps */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-black text-stone-700 uppercase tracking-wider">
                      Agronomy Production Protocol
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-[#26332A]">
                      {opp.productionPlan.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F2E7] border border-gray-200 font-medium">
                          <span className="font-black text-[#1B3C2B] shrink-0 mt-0.5">•</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Compliance & Risk Notice */}
              <InvestmentDisclaimer />

              {/* Report Action link */}
              <div className="flex justify-center pt-2">
                <button
                  id="report-this-opportunity-btn"
                  onClick={() =>
                    openReportModal({
                      type: 'opportunity',
                      id: opp.id,
                      name: opp.farmName,
                    })
                  }
                  className="text-xs text-stone-400 hover:text-rose-600 font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Flag size={13} />
                  <span>Report suspicious listing or misleading claims</span>
                </button>
              </div>
            </div>
          </div>

          {/* Sticky Bottom Actions Bar */}
          <div className="p-4 sm:p-5 border-t border-gray-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg z-20">
            <div className="hidden sm:block">
              <span className="text-xs text-stone-500 font-bold uppercase tracking-wider block">Projected Return</span>
              <span className="text-lg font-black text-[#1B3C2B]">{opp.projectedReturnPercent}% Return Rate</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                id="message-farmer-btn"
                onClick={handleMessageFarmer}
                className="flex-1 sm:flex-none px-5 py-3 rounded-xl border border-gray-200 hover:bg-[#F7F2E7] text-[#1B3C2B] font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <MessageSquare size={16} />
                <span>Message Farmer</span>
              </button>

              <button
                id="invest-now-btn"
                onClick={() => {
                  if (!isAuthenticated) {
                    setIsAuthModalOpen(true);
                    return;
                  }
                  setIsPledgeModalInternalOpen(true);
                }}
                className="flex-2 sm:flex-none px-6 py-3 rounded-xl bg-[#1B3C2B] hover:bg-[#142E21] text-white font-black text-xs sm:text-sm shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition-all transform active:scale-98"
              >
                <DollarSign size={18} />
                <span>Express Investment Interest</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Pledge Modal */}
      <InvestPledgeModal
        opportunity={opp}
        isOpen={isPledgeModalInternalOpen}
        onClose={() => setIsPledgeModalInternalOpen(false)}
      />
    </>
  );
};
