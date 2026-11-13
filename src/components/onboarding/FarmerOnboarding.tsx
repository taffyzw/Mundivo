import React, { useEffect, useRef, useState } from 'react';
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
import type { FarmerProfile } from '../../types';
import {
  FARMER_DOCUMENT_ACCEPT,
  FARMER_DOCUMENT_MAX_BYTES,
  formatFarmerDocumentSize,
  validateFarmerDocumentFile,
} from '../../lib/farmerDocuments';

type LandTenureOption = '99-Year Lease' | 'Title Deed' | 'A2 Offer Letter';

const toLandTenureOption = (value: string | undefined): LandTenureOption | '' => {
  if (value === '99-Year Lease' || value === 'Title Deed' || value === 'A2 Offer Letter') return value;
  // Accept the longer labels used by older opportunities/imports as well.
  if (value === 'Freehold Title Deed') return 'Title Deed';
  if (value === '99-Year Leasehold') return '99-Year Lease';
  if (value === 'A2 Agricultural Permit') return 'A2 Offer Letter';
  // Never guess a tenure type when the database/profile has no value.
  return '';
};

const isValidNumber = (value: number | ''): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const FarmerOnboarding: React.FC = () => {
  const { farmerProfile, saveFarmerProfile, uploadFarmerDocument, setActiveTab, showToast, completeOnboarding } = useApp();

  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionStage, setSubmissionStage] = useState<'idle' | 'saving' | 'uploading'>('idle');
  const submitInFlightRef = useRef(false);
  const [uploadError, setUploadError] = useState('');

  // Load existing values only. Missing database fields stay blank rather than
  // being replaced with invented tenure or financial defaults.
  const [farmName, setFarmName] = useState(farmerProfile?.farmName || '');
  const [province, setProvince] = useState(farmerProfile?.province || '');
  const [location, setLocation] = useState(farmerProfile?.location || '');
  const [farmSizeHectares, setFarmSizeHectares] = useState(farmerProfile?.farmSizeHa ?? 0);
  const [farmingType, setFarmingType] = useState<FarmerProfile['farmingType'] | ''>(
    farmerProfile?.farmingType || ''
  );
  const [landTenure, setLandTenure] = useState<LandTenureOption | ''>(
    toLandTenureOption(farmerProfile?.landTenure)
  );
  const [leaseNumber, setLeaseNumber] = useState(farmerProfile?.leaseNumber || '');
  const [selectedCrops, setSelectedCrops] = useState<string[]>(farmerProfile?.crops || []);
  const [fundingRequired, setFundingRequired] = useState<number | ''>(farmerProfile?.fundingRequired ?? '');
  const [projectedReturnPercent, setProjectedReturnPercent] = useState<number | ''>(farmerProfile?.projectedReturnPercent ?? '');
  const [expectedDurationMonths, setExpectedDurationMonths] = useState<number | ''>(farmerProfile?.expectedDurationMonths ?? '');
  const [purpose, setPurpose] = useState(
    farmerProfile?.purpose || farmerProfile?.description || ''
  );
  const [verificationFile, setVerificationFile] = useState<File | null>(null);

  useEffect(() => {
    if (!farmerProfile) return;
    setFarmName(farmerProfile.farmName);
    setProvince(farmerProfile.province);
    setLocation(farmerProfile.location);
    setFarmSizeHectares(farmerProfile.farmSizeHa);
    setFarmingType(farmerProfile.farmingType || '');
    setLandTenure(toLandTenureOption(farmerProfile.landTenure));
    setLeaseNumber(farmerProfile.leaseNumber || '');
    setSelectedCrops(farmerProfile.crops);
    setFundingRequired(farmerProfile.fundingRequired ?? '');
    setProjectedReturnPercent(farmerProfile.projectedReturnPercent ?? '');
    setExpectedDurationMonths(farmerProfile.expectedDurationMonths ?? '');
    setPurpose(farmerProfile.purpose || farmerProfile.description || '');
  }, [farmerProfile]);

  const handleToggleCrop = (crop: string) => {
    if (selectedCrops.includes(crop)) {
      setSelectedCrops(selectedCrops.filter((c) => c !== crop));
    } else {
      setSelectedCrops([...selectedCrops, crop]);
    }
  };

  const handleVerificationFileChange = (file: File | undefined) => {
    setUploadError('');
    if (!file) {
      setVerificationFile(null);
      return;
    }
    try {
      validateFarmerDocumentFile(file);
      setVerificationFile(file);
    } catch (error) {
      setVerificationFile(null);
      setUploadError(error instanceof Error ? error.message : 'That verification file could not be accepted.');
    }
  };

  const validateStep1 = (): boolean => {
    if (!farmName.trim()) {
      showToast('Farm name is required.', 'error');
      return false;
    }
    if (!province) {
      showToast('Select your province.', 'error');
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
    if (!farmingType) {
      showToast('Select your farming type.', 'error');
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
    if (!isValidNumber(fundingRequired) || fundingRequired < 1000) {
      showToast('Funding target must be at least $1,000.', 'error');
      return false;
    }
    if (!isValidNumber(projectedReturnPercent) || projectedReturnPercent < 5 || projectedReturnPercent > 40) {
      showToast('Projected return should be between 5% and 40%.', 'error');
      return false;
    }
    if (!isValidNumber(expectedDurationMonths) || expectedDurationMonths < 3 || expectedDurationMonths > 36) {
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

    if (submitInFlightRef.current || isSubmitting) return;
    if (!validateStep1() || !validateStep2() || !validateStep3()) return;

    // The validation above guarantees these values, but keep the types honest
    // for the save payload without replacing missing data with invented values.
    const fundingTarget = fundingRequired as number;
    const projectedReturn = projectedReturnPercent as number;
    const expectedDuration = expectedDurationMonths as number;
    const selectedLandTenure = landTenure as LandTenureOption;

    submitInFlightRef.current = true;
    setIsSubmitting(true);
    setSubmissionStage('saving');
    setUploadError('');

    let registrationCompleted = false;

    try {
      // Save farm profile first
      const profileSaveResult = await saveFarmerProfile({
        farmName: farmName.trim(),
        location: location.trim(),
        province,
        farmSizeHa: farmSizeHectares,
        landTenure: selectedLandTenure,
        leaseNumber: leaseNumber.trim(),
        crops: selectedCrops,
        fundingRequired: fundingTarget,
        projectedReturnPercent: projectedReturn,
        expectedDurationMonths: expectedDuration,
        purpose: purpose.trim(),
        experienceYears: farmerProfile?.experienceYears ?? 0,
        farmingType: farmingType || 'Commercial',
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
      if (profileSaveResult.warning) {
        showToast(profileSaveResult.warning, 'warning');
      }

      // Farm registration is complete once the farm row and the durable
      // onboarding flag are saved. A later optional document failure must not
      // send the farmer through registration again.
      const onboardingResult = await completeOnboarding();
      if (!onboardingResult.success) {
        setUploadError(onboardingResult.error || 'Farm details were saved, but we could not confirm onboarding completion. Please retry.');
        return;
      }

      // From here registration is durable. Keep the form locked so a second
      // submission cannot start while navigation is pending.
      registrationCompleted = true;

      // Upload verification document if provided
      if (verificationFile) {
        setSubmissionStage('uploading');
        const docUploadResult = await uploadFarmerDocument(verificationFile, selectedLandTenure);
        if (!docUploadResult.success) {
          setUploadError(`Farm registration is complete. Verification document upload could not be completed: ${docUploadResult.error || 'please try again later.'}`);
          showToast('Farm registration is complete. You can upload the verification document later.', 'warning');
          setTimeout(() => {
            setActiveTab('farmer-dashboard');
          }, 2000);
          return;
        }
      }

      showToast('Farm profile completed and saved!', 'success');
      setTimeout(() => {
        setActiveTab('farmer-dashboard');
      }, 1500);
    } catch {
      setUploadError('We could not complete farm registration. Please check your connection and try again.');
    } finally {
      if (!registrationCompleted) {
        submitInFlightRef.current = false;
        setIsSubmitting(false);
        setSubmissionStage('idle');
      }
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
          Create your farm profile to get matched with accredited agricultural investors.
        </p>
        <button type="button" onClick={() => setActiveTab('farmer-dashboard')} className="text-xs font-bold text-stone-500 hover:text-emerald-700">
          Exit without saving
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
                  <option value="">Select province</option>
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

              <div className="space-y-1">
                <label className="block text-xs font-bold text-stone-700 uppercase">Farming Type</label>
                <select
                  value={farmingType}
                  onChange={(e) => setFarmingType(e.target.value as FarmerProfile['farmingType'] | '')}
                  className="w-full p-3 rounded-xl border border-stone-300 text-sm bg-white text-stone-900 font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                >
                  <option value="">Select farming type</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Smallholder">Smallholder</option>
                  <option value="A2 Resettlement">A2 Resettlement</option>
                  <option value="Horticulture">Horticulture</option>
                  <option value="Mixed Farming">Mixed Farming</option>
                  <option value="Organic">Organic</option>
                </select>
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
                  placeholder="e.g. 35000"
                  onChange={(e) => setFundingRequired(e.target.value === '' ? '' : Number(e.target.value))}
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
                  placeholder="e.g. 18.5"
                  onChange={(e) => setProjectedReturnPercent(e.target.value === '' ? '' : Number(e.target.value))}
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
                placeholder="e.g. 9"
                onChange={(e) => setExpectedDurationMonths(e.target.value === '' ? '' : Number(e.target.value))}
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
                  Accepted: PDF, JPG, PNG, DOC, DOCX (Max {Math.round(FARMER_DOCUMENT_MAX_BYTES / 1024 / 1024)} MB).
                  Land tenure documents expedite verification. Uploading does not verify the document automatically.
                </p>
              </div>
              <div className="relative">
                <input
                  type="file"
                  onChange={(e) => {
                    handleVerificationFileChange(e.target.files?.[0]);
                    e.currentTarget.value = '';
                  }}
                  accept={FARMER_DOCUMENT_ACCEPT}
                  disabled={isSubmitting}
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
                  ✓ {verificationFile.name} ({formatFarmerDocumentSize(verificationFile.size)})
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
                <span>
                  {isSubmitting
                    ? submissionStage === 'uploading'
                      ? 'Uploading verification document…'
                      : 'Saving farm profile…'
                    : 'Save Farm Profile & Publish'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
