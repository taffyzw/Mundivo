import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface InvestmentDisclaimerProps {
  compact?: boolean;
}

export const InvestmentDisclaimer: React.FC<InvestmentDisclaimerProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <div
        id="investment-disclaimer-compact"
        className="flex items-center gap-2.5 p-3 rounded-2xl bg-[#C49A6C]/15 border border-[#C49A6C]/35 text-[#26332A] text-xs font-medium"
      >
        <AlertTriangle size={15} className="text-[#C49A6C] shrink-0" />
        <p className="leading-tight">
          <strong className="text-[#1B3C2B]">Investment Disclaimer:</strong> Agricultural investments involve risk. Projected returns are estimates, not guaranteed profits. Expression of interest is non-binding until legal terms are executed.
        </p>
      </div>
    );
  }

  return (
    <div
      id="investment-disclaimer-full"
      className="p-5 rounded-[24px] bg-[#C49A6C]/15 border border-[#C49A6C]/35 text-[#26332A] text-xs sm:text-sm space-y-2 shadow-xs"
    >
      <div className="flex items-center gap-2 font-black text-[#1B3C2B]">
        <ShieldAlert size={18} className="text-[#C49A6C] shrink-0" />
        <span>Mundivo Agricultural Investment & Risk Disclosure</span>
      </div>
      <p className="leading-relaxed text-stone-700 font-medium">
        All investment opportunities presented on Mundivo are simulated expressions of interest for MVP discovery purposes. Agricultural production involves biological, weather, and market price risks. Past performance and projected returns do not guarantee future yields. Users are urged to conduct independent due diligence. Real financial disbursements require accredited legal agreements and regulatory compliance under applicable Zimbabwean & international securities laws.
      </p>
    </div>
  );
};
