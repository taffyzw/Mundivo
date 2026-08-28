import React, { useState } from 'react';
import {
  Tractor,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  FileText,
  MapPin,
  Maximize2,
  BadgeCheck,
  TrendingUp,
  X,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEMO_FARMER_PROFILES } from '../../data/mockData';
import { FarmerProfile, User } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminFarmerManagement: React.FC = () => {
  const { allUsers, updateUserStatus, updateUserVerification, opportunities, products } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState('all');
  const [farmingTypeFilter, setFarmingTypeFilter] = useState('all');
  const [selectedFarmer, setSelectedFarmer] = useState<{ user: User; profile: FarmerProfile } | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    type: 'verify' | 'suspend' | 'request_docs';
    user: User;
  } | null>(null);

  // Merge users with farmer role and their farmer profiles
  const farmersList = allUsers
    .filter(u => u.role === 'farmer')
    .map(user => {
      const profile = DEMO_FARMER_PROFILES[user.id] || {
        userId: user.id,
        farmName: `${user.name} Commercial Farm`,
        location: `${user.city}, Zimbabwe`,
        province: 'Mashonaland West',
        farmSizeHa: 45,
        experienceYears: 8,
        farmingType: 'Commercial' as const,
        crops: ['Maize', 'Soybeans'],
        livestock: ['Cattle'],
        description: user.bio || 'Commercial mixed agricultural operation.',
        uniqueFeatures: ['Solar borehole', 'Center pivot irrigation'],
        images: [user.avatar],
        documents: [
          { name: '99-Year Leasehold Agreement', type: 'Land Tenure', status: 'verified' as const },
          { name: 'Agritex Inspection Certificate', type: 'Agronomy Audit', status: 'verified' as const },
        ],
        totalRaised: 15000,
        activeOpportunitiesCount: 1,
      };
      return { user, profile };
    });

  const filteredFarmers = farmersList.filter(({ user, profile }) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.farmName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      profile.crops.some(c => c.toLowerCase().includes(searchQuery.toLowerCase())) ||
      profile.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesProvince = provinceFilter === 'all' || profile.province === provinceFilter;
    const matchesType = farmingTypeFilter === 'all' || profile.farmingType === farmingTypeFilter;

    return matchesSearch && matchesProvince && matchesType;
  });

  const handleConfirmAction = (reason?: string) => {
    if (!confirmModal) return;
    const { type, user } = confirmModal;

    if (type === 'verify') {
      updateUserVerification(user.id, 'verified', 'verified_farmer');
    } else if (type === 'suspend') {
      updateUserStatus(user.id, 'suspended', reason);
    }
    setConfirmModal(null);
    if (selectedFarmer?.user.id === user.id) {
      setSelectedFarmer(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Tractor className="w-5 h-5 text-emerald-600" />
            Farmer & Commercial Estate Directory
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Review land titles, Agritex farm soil inspection certificates, crop hectarage, and operational track records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700">
            🌾 {farmersList.length} Active Producers
          </span>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700">
            📜 100% Land Audited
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
            placeholder="Search farm name, farmer, crop..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={provinceFilter}
            onChange={e => setProvinceFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Provinces</option>
            <option value="Mashonaland Central">Mashonaland Central</option>
            <option value="Mashonaland East">Mashonaland East</option>
            <option value="Mashonaland West">Mashonaland West</option>
            <option value="Manicaland">Manicaland</option>
            <option value="Midlands">Midlands</option>
            <option value="Masvingo">Masvingo</option>
            <option value="Matabeleland North">Matabeleland North</option>
            <option value="Matabeleland South">Matabeleland South</option>
          </select>
        </div>

        <div>
          <select
            value={farmingTypeFilter}
            onChange={e => setFarmingTypeFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Farming Models</option>
            <option value="Commercial">Commercial</option>
            <option value="A2 Resettlement">A2 Resettlement</option>
            <option value="Horticulture">Horticulture</option>
            <option value="Mixed Farming">Mixed Farming</option>
            <option value="Smallholder">Smallholder</option>
          </select>
        </div>
      </div>

      {/* Farmers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFarmers.map(({ user, profile }) => {
          const userOpps = opportunities.filter(o => o.farmerId === user.id);
          const userProds = products.filter(p => p.farmerId === user.id);
          const isVerified = user.verified || user.verificationStatus === 'verified';

          return (
            <div
              key={user.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="p-5 space-y-4">
                {/* Farmer Head */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                    <div>
                      <h3 className="font-bold text-slate-900 leading-tight">{user.name}</h3>
                      <p className="text-xs text-emerald-700 font-semibold mt-0.5">{profile.farmName}</p>
                    </div>
                  </div>
                  {isVerified ? (
                    <span className="p-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0" title="Verified Farmer">
                      <BadgeCheck className="w-5 h-5" />
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                      Pending
                    </span>
                  )}
                </div>

                {/* Farm Meta */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 block font-semibold">Location</span>
                    <span className="font-bold text-slate-700 truncate block">{profile.province}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Hectarage</span>
                    <span className="font-bold text-slate-700">{profile.farmSizeHa} Ha ({profile.farmingType})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Active Crops</span>
                    <span className="font-bold text-slate-700 truncate block">{profile.crops.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-semibold">Capital Raised</span>
                    <span className="font-bold text-emerald-700">${profile.totalRaised.toLocaleString()}</span>
                  </div>
                </div>

                {/* Documents preview tag */}
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Audited Documentation</span>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.documents.map((doc, idx) => (
                      <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                        <FileText className="w-3 h-3 text-slate-400" />
                        {doc.name.substring(0, 20)}...
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 font-medium">
                  {userOpps.length} Opps • {userProds.length} Listings
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedFarmer({ user, profile })}
                    className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 font-semibold text-xs rounded-xl border border-slate-200 transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Inspect Farm
                  </button>
                  <button
                    onClick={() => setConfirmModal({ type: 'verify', user })}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl transition-colors"
                  >
                    Audit Action
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Farmer Dossier Modal */}
      {selectedFarmer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={selectedFarmer.user.avatar}
                  alt={selectedFarmer.user.name}
                  className="w-12 h-12 rounded-xl object-cover border-2 border-emerald-400"
                />
                <div>
                  <h3 className="text-lg font-bold">{selectedFarmer.profile.farmName}</h3>
                  <p className="text-xs text-slate-300">Farmer: {selectedFarmer.user.name} • {selectedFarmer.profile.location}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFarmer(null)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 text-sm">
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Farm Overview & Description</h4>
                <p className="text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed">
                  {selectedFarmer.profile.description}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Unique Farm Infrastructure</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedFarmer.profile.uniqueFeatures.map((feat, i) => (
                    <span key={i} className="px-3 py-1 bg-emerald-50 text-emerald-800 font-semibold text-xs rounded-lg border border-emerald-200">
                      ✓ {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Tenure & Compliance Records</h4>
                <div className="space-y-2">
                  {selectedFarmer.profile.documents.map((doc, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <div>
                          <span className="font-bold text-slate-800 text-xs block">{doc.name}</span>
                          <span className="text-[11px] text-slate-400">Category: {doc.type}</span>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                        {doc.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmModal && (
        <AdminConfirmDialog
          isOpen={true}
          onClose={() => setConfirmModal(null)}
          onConfirm={handleConfirmAction}
          title={`Administrative Action for ${confirmModal.user.name}`}
          message="Confirm updating farm verification tier or audit notes for this producer."
          variant="success"
          confirmLabel="Grant Verified Badge"
        />
      )}
    </div>
  );
};
