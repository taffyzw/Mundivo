import React, { useState } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Check,
  TrendingUp,
  DollarSign,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const loadInvestorProfile = (userId: string) => {
  try {
    const saved = localStorage.getItem(`farmvest_investor_profile_${userId}`);
    return saved ? JSON.parse(saved) as Partial<{
      investorType: string;
      ticketSize: string;
      targetRoi: string;
      riskTolerance: string;
      preferredSectors: string[];
    }> : null;
  } catch {
    return null;
  }
};

export const InvestorOnboarding: React.FC = () => {
  const { setActiveTab, showToast, currentUser, completeOnboarding } = useApp();
  const savedProfile = loadInvestorProfile(currentUser.id);

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [investorType, setInvestorType] = useState(savedProfile?.investorType || 'Angel / Individual');
  const [ticketSize, setTicketSize] = useState(savedProfile?.ticketSize || '$5,000 - $25,000');
  const [targetRoi, setTargetRoi] = useState(savedProfile?.targetRoi || '15% - 20%');
  const [riskTolerance, setRiskTolerance] = useState(savedProfile?.riskTolerance || 'Moderate (Irrigated Commercial)');
  const [preferredSectors, setPreferredSectors] = useState<string[]>(savedProfile?.preferredSectors || [
    'Commercial Grains (Maize, Wheat)',
    'Horticulture & Export Fruits',
  ]);

  const handleToggleSector = (sec: string) => {
    if (preferredSectors.includes(sec)) {
      setPreferredSectors(preferredSectors.filter((s) => s !== sec));
    } else {
      setPreferredSectors([...preferredSectors, sec]);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError('');

    try {
      // These criteria are stored on this device until an investor-profile
      // backend is connected. Do not submit a fabricated KYC document.
      localStorage.setItem(`farmvest_investor_profile_${currentUser.id}`, JSON.stringify({
        investorType, ticketSize, targetRoi, riskTolerance, preferredSectors,
      }));

      const result = await completeOnboarding();
      if (!result.success) {
        setSubmitError(result.error || 'We could not confirm your onboarding status. Please try again.');
        return;
      }

      showToast('Investor criteria saved on this device. KYC verification is still pending.', 'info');
      setActiveTab('discover');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="investor-onboarding-container" className="max-w-2xl mx-auto w-full p-4 sm:p-6 space-y-6">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
          Step {step} of 2 • Investor Setup
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
          {step === 1 ? 'Investment Criteria & Ticket Size' : 'Sector Preferences & Risk Profile'}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
          Tailor your Mundivo discovery algorithm to match high-yielding, verified agricultural projects.
        </p>
        <button type="button" onClick={() => setActiveTab('investor-dashboard')} className="text-xs font-bold text-stone-500 hover:text-emerald-700">
          Exit setup without saving
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-5">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">Investor Classification</label>
              <select
                value={investorType}
                onChange={(e) => setInvestorType(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 font-medium"
              >
                <option value="Angel / Individual">Angel / Individual Agri-Investor</option>
                <option value="Diaspora Investor">Diaspora Investor (Remittance / Ag-Growth)</option>
                <option value="Institutional Ag-Fund">Institutional Ag-Fund / Private Equity</option>
                <option value="Corporate Off-Taker">Corporate Off-Taker & Input Financier</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700 uppercase">Target Check / Ticket Size</label>
              <div className="grid grid-cols-2 gap-2.5">
                {['$1,000 - $5,000', '$5,000 - $25,000', '$25,000 - $100,000', '$100,000+'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTicketSize(t)}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                      ticketSize === t
                        ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center gap-2"
              >
                <span>Next: Risk & Sectors</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <form onSubmit={handleComplete} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Preferred Agricultural Sectors
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  'Commercial Grains (Maize, Wheat)',
                  'Horticulture & Export Fruits',
                  'Livestock & Cattle Ranching',
                  'Poultry Broilers & Layers',
                  'Macadamia & Avocado Orchards',
                ].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => handleToggleSector(sec)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      preferredSectors.includes(sec)
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-stone-100 text-stone-700 border-stone-200'
                    }`}
                  >
                    {sec} {preferredSectors.includes(sec) ? '✓' : '+'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">Risk Appetite</label>
              <select
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900"
              >
                <option value="Conservative (Irrigated & Insured)">Conservative (Irrigated & Insured Crops Only)</option>
                <option value="Moderate (Irrigated Commercial)">Moderate (Irrigated Commercial Operations)</option>
                <option value="Aggressive (High Yield / Export Expansion)">Aggressive (High Yield / Export Expansion)</option>
              </select>
            </div>

            {submitError && (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {submitError}
              </p>
            )}

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm shadow-md flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Check size={18} />
                <span>{isSubmitting ? 'Saving…' : 'Start Exploring Farm Matches'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
