import React, { useState } from 'react';
import {
  AlertTriangle,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Eye,
  ShieldAlert,
  UserX,
  FileX,
  MessageSquare,
  Clock,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ReportItem, ReportStatus } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminReports: React.FC = () => {
  const { reports, handleReportAction, updateUserStatus, moderateOpportunity, moderateProduct } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [targetTypeFilter, setTargetTypeFilter] = useState('all');
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);

  const [actionModal, setActionModal] = useState<{
    type: 'resolve' | 'dismiss' | 'punitive';
    report: ReportItem;
    actionLabel?: string;
  } | null>(null);

  const filteredReports = reports.filter(r => {
    const matchesSearch =
      r.targetName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reporterName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.reason.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.description.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesType = targetTypeFilter === 'all' || r.targetType === targetTypeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const handleConfirm = (notes?: string) => {
    if (!actionModal) return;
    const { type, report, actionLabel } = actionModal;

    if (type === 'resolve') {
      handleReportAction(report.id, 'resolved', actionLabel || 'Admin Resolved', notes);
    } else if (type === 'dismiss') {
      handleReportAction(report.id, 'dismissed', 'Dismissed as Unsubstantiated', notes);
    } else if (type === 'punitive') {
      // Execute punitive action based on target
      if (report.targetType === 'user' || report.targetType === 'farmer' || report.targetType === 'investor') {
        updateUserStatus(report.targetId, 'suspended', `Suspended due to report: ${report.reason}. Admin note: ${notes}`);
      } else if (report.targetType === 'opportunity') {
        moderateOpportunity(report.targetId, 'rejected', `Delisted due to dispute: ${notes}`);
      } else if (report.targetType === 'product') {
        moderateProduct(report.targetId, 'removed', `Delisted due to quality complaint: ${notes}`);
      }
      handleReportAction(report.id, 'resolved', 'Punitive Action Taken: Suspended/Delisted', notes);
    }

    setActionModal(null);
    if (selectedReport?.id === report.id) {
      setSelectedReport(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            Dispute & Incident Reports Center
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Investigate reported farm fraud, late deliveries, misrepresented crop yields, and contract breaches.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200">
            ⚠ {reports.filter(r => r.status === 'pending' || r.status === 'open').length} Open Reports
          </span>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
            ✓ {reports.filter(r => r.status === 'resolved').length} Resolved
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
            placeholder="Search target, reporter, keywords..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-rose-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={targetTypeFilter}
            onChange={e => setTargetTypeFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-rose-500 focus:outline-none"
          >
            <option value="all">All Incident Categories</option>
            <option value="user">User Conduct & Impersonation</option>
            <option value="opportunity">Opportunity Yield Misrepresentation</option>
            <option value="product">Produce Quality / Non-Delivery</option>
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-rose-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending Review Only</option>
            <option value="under_review">Under Investigation</option>
            <option value="resolved">Resolved Cases</option>
            <option value="dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Reported Target</th>
                <th className="px-6 py-4">Reporter & Date</th>
                <th className="px-6 py-4">Reason / Violation</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    No active incident reports found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredReports.map(report => (
                  <tr key={report.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <span className="font-bold text-slate-900 block leading-tight">{report.targetName}</span>
                        <span className="text-xs text-slate-500 uppercase font-semibold">Type: {report.targetType}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-600">
                      <div>
                        <span className="font-semibold text-slate-800">{report.reporterName}</span>
                        <span className="text-slate-400 block">{report.timestamp}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 block max-w-fit">
                        {report.reason}
                      </span>
                      <p className="text-xs text-slate-600 mt-1 line-clamp-1">{report.description}</p>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                          report.status === 'resolved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : report.status === 'dismissed'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {report.status === 'resolved' && '✓ Resolved'}
                        {report.status === 'dismissed' && '✕ Dismissed'}
                        {report.status === 'pending' && '⚠ Pending Action'}
                        {report.status === 'under_review' && '⏳ Investigating'}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedReport(report)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect Case
                        </button>

                        {report.status !== 'resolved' && (
                          <>
                            <button
                              onClick={() => setActionModal({ type: 'punitive', report, actionLabel: 'Suspend / Delist Target' })}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-sm transition-all"
                            >
                              Take Action
                            </button>
                            <button
                              onClick={() => setActionModal({ type: 'dismiss', report })}
                              className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold text-xs transition-colors"
                            >
                              Dismiss
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Case Details Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Dispute Docket #{selectedReport.id}</h3>
                <p className="text-xs text-slate-400">Target: {selectedReport.targetName} ({selectedReport.targetType})</p>
              </div>
              <button onClick={() => setSelectedReport(null)} className="text-slate-400 hover:text-white p-1.5">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1 text-sm text-slate-700">
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 space-y-2">
                <span className="text-xs font-bold text-rose-800 uppercase tracking-wider block">Allegation / Reason</span>
                <p className="text-sm font-bold text-slate-900">{selectedReport.reason}</p>
                <p className="text-xs text-slate-700 leading-relaxed">{selectedReport.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Reporter</span>
                  <span className="font-bold text-slate-800">{selectedReport.reporterName}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Report Date</span>
                  <span className="font-bold text-slate-800">{selectedReport.timestamp}</span>
                </div>
              </div>

              {selectedReport.resolutionAction && (
                <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
                  <strong>Resolution:</strong> {selectedReport.resolutionAction}
                  {selectedReport.resolvedBy && <p className="text-emerald-700">Audited By: {selectedReport.resolvedBy} on {selectedReport.resolvedAt}</p>}
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => setActionModal({ type: 'dismiss', report: selectedReport })}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
                >
                  Dismiss Report
                </button>
                <button
                  onClick={() => setActionModal({ type: 'resolve', report: selectedReport, actionLabel: 'Resolved with mediation' })}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Mark Resolved
                </button>
                <button
                  onClick={() => setActionModal({ type: 'punitive', report: selectedReport, actionLabel: 'Punitive Suspend / Delist' })}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Suspend Violator
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {actionModal && (
        <AdminConfirmDialog
          isOpen={true}
          onClose={() => setActionModal(null)}
          onConfirm={handleConfirm}
          title={
            actionModal.type === 'punitive'
              ? `Enforce Punitive Action against ${actionModal.report.targetName}`
              : actionModal.type === 'resolve'
              ? `Resolve Report #${actionModal.report.id}`
              : `Dismiss Report #${actionModal.report.id}`
          }
          message={
            actionModal.type === 'punitive'
              ? 'This will immediately lock the user account or delist the referenced opportunity/batch from public view.'
              : 'Please enter a resolution note for the audit log.'
          }
          variant={actionModal.type === 'punitive' ? 'danger' : 'success'}
          requireReason={true}
          confirmLabel={
            actionModal.type === 'punitive'
              ? 'Enforce Penalties'
              : actionModal.type === 'resolve'
              ? 'Resolve Report'
              : 'Dismiss Report'
          }
        />
      )}
    </div>
  );
};
