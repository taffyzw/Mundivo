import React, { useState } from 'react';
import {
  Settings,
  Shield,
  Percent,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Save,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminSettings: React.FC = () => {
  const { platformSettings, updatePlatformSettings } = useApp();

  const [requireLandTenure, setRequireLandTenure] = useState(platformSettings.requireLandTenureForListing);
  const [autoModeration, setAutoModeration] = useState(platformSettings.autoFlagSuspiciousReturns);
  const [maxReturnCap, setMaxReturnCap] = useState(platformSettings.maxProjectedReturnCap);
  const [platformFee, setPlatformFee] = useState(platformSettings.platformFeePercent);
  const [maintenanceMode, setMaintenanceMode] = useState(platformSettings.maintenanceMode);

  const [categories, setCategories] = useState<string[]>(platformSettings.marketplaceCategories);
  const [newCat, setNewCat] = useState('');

  const [provinces, setProvinces] = useState<string[]>(platformSettings.supportedProvinces);
  const [newProv, setNewProv] = useState('');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlatformSettings({
      requireLandTenureForListing: requireLandTenure,
      autoFlagSuspiciousReturns: autoModeration,
      maxProjectedReturnCap: Number(maxReturnCap),
      platformFeePercent: Number(platformFee),
      maintenanceMode: maintenanceMode,
      marketplaceCategories: categories,
      supportedProvinces: provinces,
    });
  };

  const addCategory = () => {
    if (newCat.trim() && !categories.includes(newCat.trim())) {
      setCategories([...categories, newCat.trim()]);
      setNewCat('');
    }
  };

  const removeCategory = (cat: string) => {
    setCategories(categories.filter(c => c !== cat));
  };

  const addProvince = () => {
    if (newProv.trim() && !provinces.includes(newProv.trim())) {
      setProvinces([...provinces, newProv.trim()]);
      setNewProv('');
    }
  };

  const removeProvince = (prov: string) => {
    setProvinces(provinces.filter(p => p !== prov));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-5 h-5 text-slate-700" />
            Platform Security & Configuration Policies
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Limits, anti-fraud rules, fees, crop classifications and jurisdictional controls. These values are stored on this device; server-side policy enforcement is not connected yet.
          </p>
        </div>

        <button
          onClick={handleSave}
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Save Platform Changes
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Anti-Fraud & Risk Policies */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            Anti-Fraud & Verification Strictness Policies
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Toggle 1: Land Tenure Requirement */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Mandatory Land Tenure for Funding</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Require 99-year lease or title deed verification before opportunity publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequireLandTenure(!requireLandTenure)}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                  requireLandTenure ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    requireLandTenure ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Toggle 2: Auto-moderation */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Auto-flag Suspicious Returns</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Flag unusual return or dispute patterns for manual review.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoModeration(!autoModeration)}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 ${
                  autoModeration ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    autoModeration ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Numerical 1: Max Return Cap */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Max Projected Return Ceiling (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={maxReturnCap}
                  onChange={e => setMaxReturnCap(Number(e.target.value))}
                  min={5}
                  max={60}
                  className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-sm font-bold text-slate-500">% p.a.</span>
              </div>
              <p className="text-[11px] text-slate-500">Flags any farm offering over this threshold for manual risk audit.</p>
            </div>

            {/* Numerical 2: Platform Fee */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Mundivo Platform Success Fee (%)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={platformFee}
                  onChange={e => setPlatformFee(Number(e.target.value))}
                  min={0.5}
                  max={10}
                  step={0.1}
                  className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <span className="text-sm font-bold text-slate-500">%</span>
              </div>
              <p className="text-[11px] text-slate-500">Retained on successful escrow close and produce transaction.</p>
            </div>
          </div>
        </div>

        {/* Produce Categories & Supported Provinces */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Categories */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Marketplace Produce Categories</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCat}
                onChange={e => setNewCat(e.target.value)}
                placeholder="Add produce category..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={addCategory}
                className="px-3 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {categories.map(cat => (
                <span
                  key={cat}
                  className="px-3 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 border border-slate-200"
                >
                  {cat}
                  <button
                    type="button"
                    onClick={() => removeCategory(cat)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Provinces */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Supported Agro-Ecological Provinces</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newProv}
                onChange={e => setNewProv(e.target.value)}
                placeholder="Add Zimbabwean province..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={addProvince}
                className="px-3 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs hover:bg-emerald-700 transition-colors flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {provinces.map(prov => (
                <span
                  key={prov}
                  className="px-3 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 border border-slate-200"
                >
                  {prov}
                  <button
                    type="button"
                    onClick={() => removeProvince(prov)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
