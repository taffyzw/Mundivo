import React, { useEffect, useState } from 'react';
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
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const FarmerOnboarding: React.FC = () => {
  const { currentUser, farmerProfile, saveFarmerProfile, uploadFarmerDocument, setActiveTab, showToast, completeOnboarding } = useApp();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Load existing profile or use defaults
  const [farmName, setFarmName] = useState(farmerProfile?.farmName || '');
  const [province, setProvince] = useState(farmerProfile?.province || 'Mashonaland Central');
  const [location, setLocation] = useState(farmerProfile?.location || '');
  const [farmSizeHectares, setFarmSizeHectares] = useState(farmerProfile?.farmSizeHa || 50);
  const [landTenure, setLandTenure] = useState<'99-Year Lease' | 'Title Deed' | 'A2 Offer Letter'>(
    (farmerProfile?.farmingType === 'Commercial' ? '99-Year Lease' : 'A2 Offer Letter') as any
  );
  const [leaseNumber, setLeaseNumber] = useState('');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(farmerProfile?.crops || ['Maize']);
  const [fundingRequired, setFundingRequired] = useState(farmerProfile?.farmSizeHa ? 35000 : 0);
  const [projectedReturnPercent, setProjectedReturnPercent] = useState(18.5);
  const [expectedDurationMonths, setExpectedDurationMonths] = useState(9);
  const [purpose, setPurpose] = useState('');
  const [verificationFile, setVerificationFile] = useState<File | null>(null);

  useEffect(() => {
    if (!farmerProfile) return;
    setFarmName(farmerProfile.farmName);
    setProvince(farmerProfile.province);
    setLocation(farmerProfile.location);
    setFarmSizeHectares(farmerProfile.farmSizeHa);
    setSelectedCrops(farmerProfile.crops);
  }, [farmerProfile]);

  const handleToggleCrop = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      setSelectedCrops(selectedCrops.filter((c) => c !== crop));
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  const validateStep1 = (): boolean => {
    if (!farmName.trim()) {
      showToast('Farm name is required.', 'error');
      return false;
    }
    if (!location.trim()) {
      showToast('Location/district is required.', 'error');
      return false;
    }
    if (farmSizeHectares < 1) {
      showToast('Farm size must be at least 1 hectare.', 'error');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    if (!landTenure?.trim()) {
      showToast('Land tenure type is required.', 'error');
      return false;
    }
    if (selectedCrops.length === 0) {
      showToast('Select at least one crop.', 'error');
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    if (fundingRequired < 1000) {
      showToast('Funding target must be at least $1,000.', 'error');
      return false;
    }
    if (projectedReturnPercent < 5 || projectedReturnPercent > 40) {
      showToast('Projected return should be between 5% and 40%.', 'error');
      return false;
    }
    if (expectedDurationMonths < 3 || expectedDurationMonths > 36) {
      showToast('Expected duration should be between 3 and 36 months.', 'error');
      return false;
    }
    if (!purpose.trim()) {
      showToast('Funding purpose is required.', 'error');
      return false;
    }
    return true;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep3()) return;

    setIsSubmitting(true);
    setUploadError('');

    try {
      // Save farm profile first
      const profileSaveResult = await saveFarmerProfile({
        farmName: farmName.trim(),
        location: location.trim(),
        province,
        farmSizeHa: farmSizeHectares,
        landTenure,
        leaseNumber: leaseNumber.trim(),
        crops: selectedCrops,
        fundingRequired,
        projectedReturnPercent,
        expectedDurationMonths,
        purpose: purpose.trim(),
        experienceYears: 5,
        farmingType: 'Commercial',
        livestock: [],
        description: purpose.trim(),
        uniqueFeatures: [],
        images: [],
        documents: [],
        totalRaised: 0,
        activeOpportunitiesCount: 0,
      });

      if (!profileSaveResult.success) {
        setUploadError(profileSaveResult.error || 'Failed to save farm details');
        return;
      }

      // Upload verification document if provided
      if (verificationFile) {
        const docUploadResult = await uploadFarmerDocument(verificationFile, landTenure);
        if (!docUploadResult.success) {
          setUploadError(docUploadResult.error || 'Document upload failed, but farm details were saved');
          setTimeout(() => {
            setActiveTab('farmer-dashboard');
          }, 2000);
          return;
        }
      }

      showToast('Farm profile completed and saved!', 'success');
      completeOnboarding();
      setTimeout(() => {
        setActiveTab('farmer-dashboard');
      }, 1500);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="farmer-onboarding-container" className="max-w-2xl mx-auto w-full p-4 sm:p-6 space-y-6">
      {/* Progress Steps Header */}
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
          Step {step} of 3 • Farm Registration
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
          {step === 1 && 'Farm Identity & Land Location'}
          {step === 2 && 'Land Tenure & Crop Portfolio'}
          {step === 3 && 'Funding Goal & Documentation'}
        </h1>
        <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
          Create your verified farm profile to get matched with accredited agricultural investors.
        </p>
        <button type="button" onClick={() => setActiveTab('farmer-dashboard')} className="text-xs font-bold text-stone-500 hover:text-emerald-700">
          Save and finish later
        </button>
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
                placeholder="e.g. Green Valley Commercial Farm"
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-semibold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">Province</label>
                <select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                >
                  <option value="Mashonaland Central">Mashonaland Central</option>
                  <option value="Mashonaland East">Mashonaland East</option>
                  <option value="Manicaland">Manicaland</option>
                  <option value="Midlands">Midlands</option>
                  <option value="Matabeleland South">Matabeleland South</option>
                  <option value="Matabeleland North">Matabeleland North</option>
                  <option value="Harare">Harare</option>
                  <option value="Bulawayo">Bulawayo</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">District / Address</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Bindura, Harare, etc."
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">Total Farm Size (Hectares)</label>
              <input
                type="number"
                min={1}
                step={5}
                value={farmSizeHectares}
                onChange={(e) => setFarmSizeHectares(Number(e.target.value))}
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-bold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="button"
                onClick={() => validateStep1() && setStep(2)}
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md flex items-center gap-2 transition-colors"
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
                Document / Lease Reference Number (Optional)
              </label>
              <input
                type="text"
                value={leaseNumber}
                onChange={(e) => setLeaseNumber(e.target.value)}
                placeholder="e.g. MLRR-99YR-2021-8842"
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-mono text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Select Primary Crops / Enterprises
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
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50 transition-colors"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => validateStep2() && setStep(3)}
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md flex items-center gap-2 transition-colors"
              >
                <span>Continue to Financials</span>
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <form onSubmit={handleSave} className="space-y-5">
            {uploadError && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3">
                <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs font-semibold text-amber-800">{uploadError}</p>
              </div>
            )}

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
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm font-black text-emerald-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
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
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm font-black text-emerald-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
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
                className="w-full p-3 rounded-xl border border-stone-300 text-sm font-bold text-stone-900 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-stone-700 uppercase">
                Funding Purpose & Production Plan
              </label>
              <textarea
                rows={4}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Describe your production plan, inputs, and expected outcomes..."
                className="w-full p-3 rounded-xl border border-stone-300 text-sm text-stone-900 resize-none focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <div className="space-y-3 border-t border-stone-200 pt-4">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase flex items-center gap-2">
                  <FileText size={14} />
                  Upload Verification Document (Optional)
                </label>
                <p className="text-[11px] text-stone-500">
                  Accepted: PDF, JPG, PNG, DOC, DOCX (Max 10MB). Land tenure documents expedite verification.
                </p>
              </div>
              <div className="relative">
                <input
                  type="file"
                  onChange={(e) => setVerificationFile(e.target.files?.[0] || null)}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="block w-full text-sm text-stone-500
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-lg file:border-0
                    file:text-xs file:font-bold
                    file:bg-emerald-50 file:text-emerald-700
                    hover:file:bg-emerald-100
                    cursor-pointer"
                />
              </div>
              {verificationFile && (
                <p className="text-xs text-emerald-700 font-semibold">
                  ✓ {verificationFile.name} ({(verificationFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-stone-300 text-stone-700 text-xs font-bold hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-sm shadow-md flex items-center gap-2 transition-colors"
              >
                <Check size={18} />
                <span>{isSubmitting ? 'Saving & Publishing...' : 'Save Farm Profile & Publish'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
