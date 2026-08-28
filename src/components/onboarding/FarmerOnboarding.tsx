import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  ChevronLeft,
  Sprout,
  ShieldCheck,
  MapPin,
  DollarSign,
  FileText,
  Upload,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InvestmentOpportunity } from '../../types';

export const FarmerOnboarding: React.FC = () => {
  const { currentUser, setCurrentUser, setOpportunities, setActiveTab, showToast, submitVerificationDoc } = useApp();

  const [step, setStep] = useState(1);
  const [farmName, setFarmName] = useState('Nyati Commercial Agricultural Estate');
  const [province, setProvince] = useState('Mashonaland Central');
  const [location, setLocation] = useState('Bindura, Mashonaland Central');
  const [farmSizeHectares, setFarmSizeHectares] = useState(85);
  const [landTenure, setLandTenure] = useState<'99-Year Lease' | 'Title Deed' | 'A2 Offer Letter'>('99-Year Lease');
  const [leaseNumber, setLeaseNumber] = useState('MLRR-99YR-2021-8842');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(['Maize', 'Soybeans']);
  const [fundingRequired, setFundingRequired] = useState(35000);
  const [projectedReturnPercent, setProjectedReturnPercent] = useState(18.5);
  const [expectedDurationMonths, setExpectedDurationMonths] = useState(9);
  const [purpose, setPurpose] = useState(
    'Commercial summer grain production across 50 Ha with solar drip irrigation and certified hybrid seeds.'
  );

  const handleToggleCrop = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      setSelectedCrops(selectedCrops.filter((c) => c !== crop));
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  const handleFinish = (e: React.FormEvent) => {
    e.preventDefault();

    // Create the opportunity
    const newOpportunity: InvestmentOpportunity = {
      id: `opp_${Date.now()}`,
      farmerId: currentUser.id,
      farmerName: currentUser.name,
      farmerAvatar: currentUser.avatar,
      farmerVerified: true,
      farmName,
      location,
      province,
      farmSizeHectares,
      landTenure,
      category: selectedCrops.join(' & ') + ' Production',
      crops: selectedCrops,
      fundingRequired,
      amountRaised: 0,
      currency: 'USD',
      projectedReturnPercent,
      expectedDurationMonths,
      riskLevel: 'Medium',
      purpose,
      productionCapacity: '400 MT Target Yield',
      expectedHarvest: 'April 2025',
      description: `${farmName} is an established commercial farming enterprise in ${province} seeking investment for ${selectedCrops.join(', ')} expansion.`,
      productionPlan: [
        'Land preparation, ripping and liming to target pH 6.0',
        'Certified hybrid seed sowing with basal compound fertilizers',
        'Center-pivot scheduled irrigation cycles and weed control',
        'Harvesting, moisture testing, and silo storage',
      ],
      farmStory: 'Operating since 2018 with verified soil pH tests, perennial water rights, and automated center pivot irrigation.',
      status: 'active',
      images: [
        'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
        'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&auto=format&fit=crop&q=80',
      ],
      milestones: [
        { title: 'Land Preparation & Basal Fertilizer', timeline: 'Month 1', completed: false },
        { title: 'Seed Drilling & Pre-Emergence Spraying', timeline: 'Month 2', completed: false },
        { title: 'Top Dressing & Crop Protection', timeline: 'Month 4', completed: false },
        { title: 'Harvesting, Grain Drying & Off-Take', timeline: 'Month 8', completed: false },
      ],
      financialBreakdown: [
        { item: 'Certified Hybrid Seeds', cost: Math.round(fundingRequired * 0.25) },
        { item: 'Compound D & Ammonium Nitrate Fertilizer', cost: Math.round(fundingRequired * 0.45) },
        { item: 'Crop Protection & Herbicides', cost: Math.round(fundingRequired * 0.15) },
        { item: 'Harvest Fuel & Logistics', cost: Math.round(fundingRequired * 0.15) },
      ],
      matchScore: 95,
      matchReasons: ['Verified 99-Yr Lease', 'High Soil Quality Score', 'Target Return Aligned'],
      featured: true,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setOpportunities((prev) => [newOpportunity, ...prev]);

    // Submit verification doc
    submitVerificationDoc(landTenure, leaseNumber, `${farmName.replace(/\s+/g, '_')}_Lease_Doc.pdf`);

    showToast('Farm Campaign Created & Submitted for Verification!', 'success');
    setActiveTab('discover');
  };

  return (
    <div id="farmer-onboarding-container" className="max-w-2xl mx-auto w-full p-4 sm:p-6 space-y-6">
      {/* Progress Steps Header */}
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
          Step {step} of 3 • Farmer Registration
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
          {step === 1 && 'Farm Identity & Land Location'}
          {step === 2 && 'Land Tenure & Crop Portfolio'}
          {step === 3 && 'Funding Goal & Production Plan'}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
          Create your verified farm profile to get matched with accredited agricultural investors.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">Farm Name</label>
              <input
                type="text"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-semibold text-stone-900"
                placeholder="e.g. Green Valley Commercial Farm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">Province</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 font-medium"
                >
                  <option value="Mashonaland Central">Mashonaland Central</option>
                  <option value="Mashonaland East">Mashonaland East</option>
                  <option value="Manicaland">Manicaland</option>
                  <option value="Midlands">Midlands</option>
                  <option value="Matabeleland South">Matabeleland South</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">District / Address</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm text-stone-900"
                  placeholder="Bindura, Mashonaland Central"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">Total Farm Size (Hectares)</label>
              <input
                type="number"
                min={1}
                value={farmSizeHectares}
                onChange={(e) => setFarmSizeHectares(Number(e.target.value))}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-bold text-stone-900"
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center gap-2"
              >
                <span>Continue to Land Tenure</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Land Tenure Verification
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['99-Year Lease', 'Title Deed', 'A2 Offer Letter'] as const).map((tenure) => (
                  <button
                    key={tenure}
                    type="button"
                    onClick={() => setLandTenure(tenure)}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                      landTenure === tenure
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-600'
                        : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {tenure}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Document / Lease Reference Number
              </label>
              <input
                type="text"
                value={leaseNumber}
                onChange={(e) => setLeaseNumber(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-mono text-stone-900"
                placeholder="e.g. MLRR-99YR-2021-8842"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Select Primary Crops / Enterpises
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  'Maize',
                  'Soybeans',
                  'Wheat',
                  'Macadamia',
                  'Blueberries',
                  'Broilers',
                  'Cattle Feedlot',
                  'Tomatoes',
                  'Potatoes',
                ].map((crop) => (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => handleToggleCrop(crop)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      selectedCrops.includes(crop)
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
                    }`}
                  >
                    {crop} {selectedCrops.includes(crop) ? '✓' : '+'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold text-sm shadow-md flex items-center gap-2"
              >
                <span>Continue to Financials</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={handleFinish} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">
                  Funding Target (USD)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={fundingRequired}
                  onChange={(e) => setFundingRequired(Number(e.target.value))}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm font-black text-emerald-900"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">
                  Projected Return to Investor (%)
                </label>
                <input
                  type="number"
                  min={5}
                  max={40}
                  step={0.5}
                  value={projectedReturnPercent}
                  onChange={(e) => setProjectedReturnPercent(Number(e.target.value))}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm font-black text-emerald-900"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Expected Cycle Duration (Months)
              </label>
              <input
                type="number"
                min={3}
                max={36}
                value={expectedDurationMonths}
                onChange={(e) => setExpectedDurationMonths(Number(e.target.value))}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-bold text-stone-900"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Funding Purpose Summary
              </label>
              <textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm text-stone-900 resize-none"
              />
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold"
              >
                Back
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm shadow-md flex items-center gap-2"
              >
                <Check size={18} />
                <span>Publish Farm Campaign</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
