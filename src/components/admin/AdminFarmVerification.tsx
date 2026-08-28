import React, { useState } from 'react';
import {
  FileCheck,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  MapPin,
  Eye,
  Download,
  ShieldCheck,
  ExternalLink,
  HelpCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VerificationRequest } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminFarmVerification: React.FC = () => {
  const {
    verificationRequests,
    handleVerificationAction,
    requestMoreVerificationInfo,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);

  const [actionModal, setActionModal] = useState<{
    type: 'approve' | 'reject' | 'request_info';
    request: VerificationRequest;
  } | null>(null);

  const filteredRequests = verificationRequests.filter(req => {
    const matchesSearch =
      req.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.farmOrCompanyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.documentNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDocType = docTypeFilter === 'all' || req.documentType.includes(docTypeFilter);
    const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

    return matchesSearch && matchesDocType && matchesStatus;
  });

  const handleConfirm = (notes?: string) => {
    if (!actionModal) return;
    const { type, request } = actionModal;

    if (type === 'approve') {
      handleVerificationAction(request.id, 'approved', notes);
    } else if (type === 'reject') {
      handleVerificationAction(request.id, 'rejected', notes);
    } else if (type === 'request_info') {
      requestMoreVerificationInfo(request.id, notes || 'Please provide updated Agritex survey documents.');
    }

    setActionModal(null);
    if (selectedRequest?.id === request.id) {
      setSelectedRequest(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-amber-600" />
            Land Tenure & Farm Verification Center
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Verification workflow for 99-Year Leases, Freehold Title Deeds, A2 Permits, and Agritex Inspection Certs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
            ⏳ {verificationRequests.filter(v => v.status === 'pending').length} Pending Audit
          </span>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
            ✓ {verificationRequests.filter(v => v.status === 'approved').length} Cleared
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
            placeholder="Search applicant, farm, doc number..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500 focus:outline-none bg-slate-50"
          />
        </div>

        <div>
          <select
            value={docTypeFilter}
            onChange={e => setDocTypeFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-500 focus:outline-none"
          >
            <option value="all">All Document Types</option>
            <option value="99-Year Lease">99-Year Lease / Leasehold</option>
            <option value="Title Deed">Freehold Title Deed</option>
            <option value="A2">A2 Agricultural Permit / Offer Letter</option>
            <option value="Agritex">Agritex Inspection Certificate</option>
            <option value="Company">Company Registration / CR14</option>
          </select>
        </div>

        <div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full py-2 px-3 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-amber-500 focus:outline-none"
          >
            <option value="pending">Pending Review Only</option>
            <option value="approved">Approved & Verified</option>
            <option value="rejected">Rejected / Incomplete</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4">Applicant & Entity</th>
                <th className="px-6 py-4">Document Category</th>
                <th className="px-6 py-4">Registration #</th>
                <th className="px-6 py-4">Submitted Date</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Verification Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    No verification documents found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRequests.map(req => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <span className="font-bold text-slate-900 block leading-tight">{req.userName}</span>
                        <span className="text-xs text-emerald-700 font-semibold">{req.farmOrCompanyName}</span>
                        <span className="text-[11px] text-slate-400 block uppercase font-medium mt-0.5">
                          Role: {req.userRole}
                        </span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <span className="font-semibold text-slate-800 text-xs block">{req.documentType}</span>
                          <span className="text-[11px] text-slate-500 font-mono truncate max-w-[150px] block">
                            {req.documentFileName}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-xs font-mono font-bold text-slate-700">
                      {req.documentNumber}
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-500">
                      {req.submittedAt}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                          req.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : req.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {req.status === 'approved' && '✓ Approved'}
                        {req.status === 'rejected' && '✕ Rejected'}
                        {req.status === 'pending' && '⏳ Pending'}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedRequest(req)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Inspect Doc
                        </button>

                        {req.status === 'pending' && (
                          <>
                            <button
                              onClick={() => setActionModal({ type: 'approve', request: req })}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-all"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => setActionModal({ type: 'reject', request: req })}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs transition-colors"
                            >
                              Reject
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

      {/* Document Inspector Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Document Inspection: {selectedRequest.documentType}</h3>
                <p className="text-xs text-slate-400">Applicant: {selectedRequest.userName} • {selectedRequest.farmOrCompanyName}</p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 text-sm text-slate-700">
              {/* Document Mock View / Preview Card */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
                <FileText className="w-12 h-12 text-amber-600 mx-auto" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{selectedRequest.documentFileName}</h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">Ref: {selectedRequest.documentNumber}</p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white rounded-full text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Authenticity Signature Valid
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Submission Timestamp</span>
                  <span className="font-bold text-slate-800">{selectedRequest.submittedAt}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Verification Status</span>
                  <span className="font-bold text-slate-800 capitalize">{selectedRequest.status}</span>
                </div>
              </div>

              {selectedRequest.rejectionReason && (
                <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-800">
                  <strong>Rejection Reason:</strong> {selectedRequest.rejectionReason}
                </div>
              )}

              {/* Action Buttons inside inspector */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => setActionModal({ type: 'request_info', request: selectedRequest })}
                  className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs rounded-xl transition-colors"
                >
                  Request Additional Docs
                </button>
                <button
                  onClick={() => setActionModal({ type: 'reject', request: selectedRequest })}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs rounded-xl transition-colors"
                >
                  Reject Application
                </button>
                <button
                  onClick={() => setActionModal({ type: 'approve', request: selectedRequest })}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Approve & Grant Verified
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
            actionModal.type === 'approve'
              ? `Approve Verification: ${actionModal.request.userName}`
              : actionModal.type === 'reject'
              ? `Reject Verification: ${actionModal.request.userName}`
              : `Request Documentation: ${actionModal.request.userName}`
          }
          message={
            actionModal.type === 'approve'
              ? 'Approving this document will immediately upgrade the user to Verified status with the green Verified Farmer/Investor badge.'
              : 'Please enter notes explaining the decision to the applicant.'
          }
          variant={actionModal.type === 'approve' ? 'success' : actionModal.type === 'reject' ? 'danger' : 'warning'}
          requireReason={actionModal.type !== 'approve'}
          confirmLabel={
            actionModal.type === 'approve'
              ? 'Approve Document'
              : actionModal.type === 'reject'
              ? 'Reject Document'
              : 'Send Request'
          }
        />
      )}
    </div>
  );
};
