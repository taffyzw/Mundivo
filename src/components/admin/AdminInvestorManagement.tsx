import React, { useState } from 'react';
import {
  Briefcase,
  Search,
  Filter,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  MapPin,
  FileCheck,
  Eye,
  X,
  Building,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEMO_INVESTOR_PROFILES } from '../../data/mockData';
import { InvestorProfile, User } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminInvestorManagement: React.FC = () => {
  const { allUsers, pledges, updateUserStatus, updateUserVerification } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [investorTypeFilter, setInvestorTypeFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [selectedInvestor, setSelectedInvestor] = useState<{ user: User; profile: InvestorProfile } | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    type: 'verify' | 'suspend';
    user: User;
  } | null>(null);

  const investorsList = allUsers
    .filter(u => u.role === 'investor')
    .map(user => {
      // Fall back to neutral account information rather than inventing an
      // investment company, mandate, ticket size or portfolio total.
      const profile = DEMO_INVESTOR_PROFILES[user.id] || {
        userId: user.id,
        companyOrName: user.name,
        investorType: 'Individual Angel' as const,
        location: [user.city, user.country].filter(Boolean).join(', ') || 'Not recorded',
        experienceYears: 0,
        investmentRangeMin: 0,
        investmentRangeMax: 0,
        preferredSectors: [],
        preferredProvinces: [],
        riskTolerance: 'Medium' as const,
        preferredDurationMonths: 0,
        expectedReturnMin: 0,
        totalInvested: 0,
        activeInvestmentsCount: 0,
      };
      return { user, profile };
    });

  const filteredInvestors = investorsList.filter(({ user, profile }) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.companyOrName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = investorTypeFilter === 'all' || profile.investorType === investorTypeFilter;
    const matchesRisk = riskFilter === 'all' || profile.riskTolerance === riskFilter;

    return matchesSearch && matchesType && matchesRisk;
  });

  const handleConfirmAction = (reason?: string) => {
    if (!confirmModal) return;
    const { type, user } = confirmModal;

    if (type === 'verify') {
      updateUserVerification(user.id, 'verified', 'accredited_investor');
    } else if (type === 'suspend') {
      updateUserStatus(user.id, 'suspended', reason);
    }
    setConfirmModal(null);
    if (selectedInvestor?.user.id === user.id) {
      setSelectedInvestor(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-600" />
            Investor & Venture Capital Directory
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Audit proof of funds, KYC accreditation, risk profiles, and capital disbursement commitments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700">
            💼 {investorsList.length} Capital Providers
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700">
            💵 ${pledges.reduce((acc, p) => acc + p.amount, 0).toLocaleString()} Committed Pledges
          </span>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search investor, fund, syndicate..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={investorTypeFilter}
            onChange={e => setInvestorTypeFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="all">All Investor Tiers</option>
            <option value="Individual Angel">Individual Angel</option>
            <option value="Impact Fund">Impact Fund</option>
            <option value="Agri-Venture">Agri-Venture</option>
            <option value="Syndicate">Syndicate</option>
            <option value="Diaspora Investor">Diaspora Investor</option>
          </select>
        </div>

        <div>
          <select
            value={riskFilter}
            onChange={e => setRiskFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-blue-500 focus:outline-none"
          >
            <option value="all">All Risk Profiles</option>
            <option value="Low">Low Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="High">High Risk</option>
          </select>
        </div>
      </div>

      {/* Investors List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredInvestors.map(({ user, profile }) => {
          const userPledges = pledges.filter(p => p.investorId === user.id);
          const isVerified = user.verified || user.verificationStatus === 'verified';

          return (
            <div
              key={user.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h3 className="font-bold text-slate-900 leading-tight">{user.name}</h3>
                      <p className="text-xs text-blue-700 font-semibold mt-0.5">{profile.companyOrName}</p>
                    </div>
                  </div>
                  {isVerified ? (
                    <span className="p-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 shrink-0" title="Accredited Investor">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                      Pending KYC
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block font-semibold">Tier</span>
                    <span className="font-bold text-slate-700">{profile.investorType}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Risk Level</span>
                    <span className={`font-bold ${profile.riskTolerance === 'Low' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {profile.riskTolerance} Risk
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Ticket Size</span>
                    <span className="font-bold text-slate-700">
                      ${profile.investmentRangeMin.toLocaleString()} - ${profile.investmentRangeMax.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Active Pledges</span>
                    <span className="font-bold text-emerald-700">{userPledges.length} Active Rounds</span>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Target Sectors</span>
                  <div className="flex flex-wrap gap-1">
                    {profile.preferredSectors.map((sec, idx) => (
                      <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                        {sec}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-medium">
                  {user.city}, {user.country}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedInvestor({ user, profile })}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect KYC
                  </button>
                  <button
                    onClick={() => setConfirmModal({ type: 'verify', user })}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-xl transition-colors"
                  >
                    Verify KYC
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Investor Dossier Modal */}
      {selectedInvestor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={selectedInvestor.user.avatar}
                  alt={selectedInvestor.user.name}
                  className="w-12 h-12 rounded-xl object-cover border-2 border-blue-400"
                />
                <div>
                  <h3 className="text-lg font-bold">{selectedInvestor.profile.companyOrName}</h3>
                  <p className="text-xs text-slate-300">Investor: {selectedInvestor.user.name} • {selectedInvestor.profile.investorType}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedInvestor(null)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Ticket Range</span>
                  <span className="font-bold text-slate-800">
                    ${selectedInvestor.profile.investmentRangeMin.toLocaleString()} - ${selectedInvestor.profile.investmentRangeMax.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Risk Tolerance</span>
                  <span className="font-bold text-slate-800">{selectedInvestor.profile.riskTolerance}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Min ROI Expectation</span>
                  <span className="font-bold text-emerald-700">{selectedInvestor.profile.expectedReturnMin}% p.a.</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-xs text-slate-400 uppercase font-semibold block">Total Deployed</span>
                  <span className="font-bold text-slate-800">${selectedInvestor.profile.totalInvested.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Proof of Funds & Incorporation</h4>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">CR14 Certificate of Incorporation</span>
                    <span className="text-slate-500 font-bold">Not provided</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">Source of Funds Declaration</span>
                    <span className="text-slate-500 font-bold">Not provided</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">Anti-Money Laundering (AML) Screening</span>
                    <span className="text-slate-500 font-bold">Not run</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation */}
      {confirmModal && (
        <AdminConfirmDialog
          isOpen={true}
          onClose={() => setConfirmModal(null)}
          onConfirm={handleConfirmAction}
          title={`Update Status for ${confirmModal.user.name}`}
          message="Confirm updating accredited investor verification tier."
          variant="info"
          confirmLabel="Grant Accredited Tier"
        />
      )}
    </div>
  );
};
