import React, { useState } from 'react';
import {
  TrendingUp,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  DollarSign,
  Calendar,
  Percent,
  MapPin,
  Sparkles,
  ShieldCheck,
  Building,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InvestmentOpportunity, OpportunityModerationStatus } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminInvestmentModeration: React.FC = () => {
  const { opportunities, moderateOpportunity } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOpp, setSelectedOpp] = useState<InvestmentOpportunity | null>(null);

  const [confirmModal, setConfirmModal] = useState<{
    type: OpportunityModerationStatus;
    opportunity: InvestmentOpportunity;
  } | null>(null);

  const categoryOptions = Array.from(
    new Set<string>(opportunities.map(opportunity => String(opportunity.category || '')).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const filteredOpportunities = opportunities.filter(opp => {
    const matchesSearch =
      opp.farmName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opp.farmerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opp.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      opp.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSector = sectorFilter === 'all' || opp.category === sectorFilter;
    const currentModStatus = (opp as any).moderationStatus || (opp.status === 'pending_approval' ? 'pending_approval' : opp.status === 'active' ? 'active' : 'pending_approval');
    const matchesStatus = statusFilter === 'all' || currentModStatus === statusFilter || opp.status === statusFilter;

    return matchesSearch && matchesSector && matchesStatus;
  });

  const handleConfirmAction = (reason?: string) => {
    if (!confirmModal) return;
    const { type, opportunity } = confirmModal;

    moderateOpportunity(opportunity.id, type, reason);
    setConfirmModal(null);
    if (selectedOpp?.id === opportunity.id) {
      setSelectedOpp(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            Investment Opportunity Moderation
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Audit agricultural return models, irrigation feasibility, crop budgets, and projected yields before listing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
            📊 {opportunities.length} Listed Rounds
          </span>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            💵 ${opportunities.reduce((acc, o) => acc + o.fundingRequired, 0).toLocaleString()} Capital Target
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search farm, producer, sector..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={sectorFilter}
            onChange={e => setSectorFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Agricultural Categories</option>
            {categoryOptions.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
          >
            <option value="all">All Moderation Statuses</option>
            <option value="active">Active & Listed</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="rejected">Rejected / Delisted</option>
            <option value="funded">Fully Funded</option>
          </select>
        </div>
      </div>

      {/* Opportunities List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Opportunity & Farm</th>
                <th className="px-6 py-4">Sector & Location</th>
                <th className="px-6 py-4">Target / Raised</th>
                <th className="px-6 py-4">Projected ROI</th>
                <th className="px-6 py-4">Moderation Status</th>
                <th className="px-6 py-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOpportunities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No investment opportunities found.
                  </td>
                </tr>
              ) : (
                filteredOpportunities.map(opp => {
                  const percentFunded = opp.fundingRequired > 0
                    ? Math.round((opp.amountRaised / opp.fundingRequired) * 100)
                    : 0;
                  const modStatus = (opp as any).moderationStatus || (opp.status === 'pending_approval' ? 'pending_approval' : opp.status === 'active' ? 'active' : 'pending_approval');

                  return (
                    <tr key={opp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={opp.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
                            alt={opp.farmName}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block leading-tight">{opp.farmName}</span>
                            <span className="text-xs text-slate-500">Producer: {opp.farmerName}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="text-xs font-semibold text-slate-800 block">{opp.category}</span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {opp.location}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-slate-800">
                            ${opp.amountRaised.toLocaleString()} <span className="text-slate-400 font-normal">/ ${opp.fundingRequired.toLocaleString()}</span>
                          </div>
                          <div className="w-24 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${Math.min(percentFunded, 100)}%` }} />
                          </div>
                          <span className="text-[10px] text-slate-500 font-semibold">{percentFunded}% funded</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Percent className="w-3 h-3" />
                          {opp.projectedReturnPercent}% ({opp.expectedDurationMonths}m)
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                            modStatus === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : modStatus === 'rejected'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {modStatus === 'active' && '✓ Active'}
                          {modStatus === 'rejected' && '✕ Delisted'}
                          {modStatus === 'pending_approval' && '⏳ Pending Review'}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedOpp(opp)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Review
                          </button>

                          {modStatus !== 'active' ? (
                            <button
                              onClick={() => setConfirmModal({ type: 'active', opportunity: opp })}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-all"
                            >
                              Approve
                            </button>
                          ) : (
                            <button
                              onClick={() => setConfirmModal({ type: 'rejected', opportunity: opp })}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors"
                            >
                              Delist
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Opportunity Details Inspector Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">{selectedOpp.farmName}</h3>
                <p className="text-xs text-slate-400">Producer: {selectedOpp.farmerName} • Sector: {selectedOpp.category}</p>
              </div>
              <button
                onClick={() => setSelectedOpp(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-slate-700">
              <img
                src={selectedOpp.images?.[0] || '/images/zimbabwe/farm-landscape.svg'}
                alt={selectedOpp.farmName}
                className="w-full h-44 rounded-2xl object-cover border border-slate-200 shadow-sm"
              />

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Funding Target</span>
                  <span className="font-bold text-slate-900 text-sm">${selectedOpp.fundingRequired.toLocaleString()}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Projected Return</span>
                  <span className="font-bold text-emerald-700 text-sm">{selectedOpp.projectedReturnPercent}%</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Tenure / Risk</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedOpp.riskLevel} Risk</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5">Project Overview</h4>
                <p className="text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-100 leading-relaxed">
                  {selectedOpp.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => setConfirmModal({ type: 'rejected', opportunity: selectedOpp })}
                  className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs rounded-xl transition-colors"
                >
                  Reject & Request Revisions
                </button>
                <button
                  onClick={() => setConfirmModal({ type: 'active', opportunity: selectedOpp })}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Approve for Discovery
                </button>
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
          title={
            confirmModal.type === 'active'
              ? `Approve Round: ${confirmModal.opportunity.farmName}`
              : `Delist / Reject: ${confirmModal.opportunity.farmName}`
          }
          message={
            confirmModal.type === 'active'
              ? 'Approving will publish this opportunity to the investor discover card deck and public investment directory.'
              : 'Please provide moderation notes explaining why this campaign cannot be approved.'
          }
          variant={confirmModal.type === 'active' ? 'success' : 'danger'}
          requireReason={confirmModal.type !== 'active'}
          confirmLabel={confirmModal.type === 'active' ? 'Approve & List' : 'Delist Opportunity'}
        />
      )}
    </div>
  );
};
