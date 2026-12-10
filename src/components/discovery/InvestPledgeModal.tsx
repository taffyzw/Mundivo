import React, { useState } from 'react';
import { X, DollarSign, TrendingUp, Calendar, ShieldCheck, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InvestmentOpportunity } from '../../types';
import { InvestmentDisclaimer } from '../common/InvestmentDisclaimer';

interface InvestPledgeModalProps {
  opportunity: InvestmentOpportunity | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvestPledgeModal: React.FC<InvestPledgeModalProps> = ({
  opportunity,
  isOpen,
  onClose,
}) => {
  const { createPledge, isOnline, showToast } = useApp();
  const [pledgeAmount, setPledgeAmount] = useState<number>(() =>
    opportunity ? Math.round(opportunity.fundingRequired * 0.2) : 2500
  );
  const [notes, setNotes] = useState<string>('');
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);

  if (!isOpen || !opportunity) return null;

  const minPledge = 500;
  const maxPledge = opportunity.fundingRequired - opportunity.amountRaised || opportunity.fundingRequired;
  const projectedReturnAmount = pledgeAmount * (1 + opportunity.projectedReturnPercent / 100);
  const projectedProfit = projectedReturnAmount - pledgeAmount;

  const handlePledgeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) return;
    // Investment pledges are a financial/server-side operation and must never
    // be simulated as successful while offline.
    if (!isOnline) {
      showToast('Investment pledges require an internet connection. Please reconnect and try again.', 'warning');
      return;
    }
    createPledge(pledgeAmount, opportunity, notes);
    onClose();
  };

  return (
    <div
      id="invest-pledge-modal-overlay"
      className="ui-modal-overlay"
    >
      <div
        id="invest-pledge-modal-card"
        className="ui-modal-panel my-6 w-full max-w-lg animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 bg-[#1B3C2B] text-white">
          <div>
            <span className="text-[11px] uppercase tracking-widest text-[#E5E0CE] font-black">
              Expression of Investment Interest
            </span>
            <h3 className="text-lg font-black truncate max-w-xs sm:max-w-sm mt-0.5">{opportunity.farmName}</h3>
          </div>
          <button
            id="close-pledge-modal-btn"
            onClick={onClose}
            className="p-2 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handlePledgeSubmit} className="p-6 sm:p-7 space-y-5">
          {/* Farm Quick Overview */}
          <div className="flex items-center gap-3.5 p-4 rounded-[22px] bg-[#F7F2E7] border border-gray-200">
            <img
              src={opportunity.images?.[0] || '/images/zimbabwe/farm-landscape.svg' || opportunity.farmerAvatar}
              alt={opportunity.farmName}
              className="w-14 h-14 rounded-2xl object-cover border border-gray-300"
            />
            <div className="flex-1 min-w-0">
              <h4 className="font-black text-[#1B3C2B] text-sm truncate">{opportunity.category}</h4>
              <p className="text-xs text-stone-500 font-medium">📍 {opportunity.location}</p>
              <div className="flex items-center gap-3 text-xs font-bold text-[#1B3C2B] mt-1">
                <span>Target: ${opportunity.fundingRequired.toLocaleString()}</span>
                <span>•</span>
                <span>{opportunity.expectedDurationMonths} Months Term</span>
              </div>
            </div>
          </div>

          {/* Amount Slider & Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-stone-700 uppercase tracking-wider">
                Select Pledge Amount (USD)
              </label>
              <span className="text-xs font-bold text-[#B65C45]">
                Remaining: ${(opportunity.fundingRequired - opportunity.amountRaised).toLocaleString()}
              </span>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-stone-400">
                <DollarSign size={18} />
              </div>
              <input
                id="pledge-amount-input"
                type="number"
                min={minPledge}
                max={opportunity.fundingRequired}
                step={250}
                value={pledgeAmount}
                onChange={(e) => setPledgeAmount(Math.max(0, Number(e.target.value)))}
                className="w-full pl-10 pr-4 py-3 text-xl font-black text-[#1B3C2B] bg-[#F7F2E7] rounded-2xl border border-gray-200 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B]"
              />
            </div>

            <input
              id="pledge-range-slider"
              type="range"
              min={minPledge}
              max={opportunity.fundingRequired}
              step={500}
              value={pledgeAmount}
              onChange={(e) => setPledgeAmount(Number(e.target.value))}
              className="w-full accent-[#1B3C2B] h-2 bg-stone-200 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-xs text-stone-400 font-medium">
              <span>${minPledge.toLocaleString()} Min</span>
              <span>${(opportunity.fundingRequired / 2).toLocaleString()}</span>
              <span>${opportunity.fundingRequired.toLocaleString()} Full Target</span>
            </div>
          </div>

          {/* Projected Returns Calculator */}
          <div className="p-4 sm:p-5 rounded-[24px] bg-[#E5E0CE]/50 border border-[#6F8B5E]/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1B3C2B]">Projected Return Rate</span>
              <span className="text-xs font-black text-[#1B3C2B] bg-[#E5E0CE] border border-[#6F8B5E]/40 px-2.5 py-0.5 rounded-full">
                {opportunity.projectedReturnPercent}% Projected
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#6F8B5E]/30">
              <div>
                <span className="text-xs text-stone-600 block font-medium">Estimated Profit</span>
                <span className="text-lg font-black text-[#1B3C2B]">
                  +${projectedProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
              <div>
                <span className="text-xs text-stone-600 block font-medium">Est. Payout at Maturity</span>
                <span className="text-lg font-black text-[#B65C45]">
                  ${projectedReturnAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>
          </div>

          {/* Investor Note / Message */}
          <div className="space-y-1.5">
            <label className="block text-xs font-black text-stone-700 uppercase tracking-wider">
              Note to Farmer (Optional)
            </label>
            <input
              id="pledge-note-input"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Interested in summer maize input cycle; will review term sheet."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-[#F7F2E7] text-xs sm:text-sm text-[#26332A] font-medium focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B3C2B]"
            />
          </div>

          {/* Disclaimer & Risk Acceptance */}
          <InvestmentDisclaimer compact />

          {!isOnline && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
              You are offline. Investment pledges need an internet connection and cannot be completed right now.
            </div>
          )}

          <label className="flex items-start gap-2.5 cursor-pointer text-xs text-stone-700 font-medium select-none">
            <input
              id="pledge-terms-checkbox"
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-[#1B3C2B] rounded border-gray-300 focus:ring-[#1B3C2B]"
            />
            <span>
              I understand this action records a non-binding expression of investment interest on Mundivo and initiates direct term sheet negotiations with the farm operator.
            </span>
          </label>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              id="cancel-pledge-btn"
              onClick={onClose}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-600 hover:text-stone-900 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submit-pledge-btn"
              disabled={!agreedToTerms || pledgeAmount <= 0 || !isOnline}
              className="px-6 py-2.5 text-xs sm:text-sm font-black text-white bg-[#1B3C2B] hover:bg-[#142E21] disabled:opacity-40 disabled:cursor-not-allowed rounded-xl shadow-md transition-colors flex items-center gap-2"
            >
              <Check size={18} />
              <span>{isOnline ? 'Confirm Expression of Interest' : 'Requires internet connection'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
