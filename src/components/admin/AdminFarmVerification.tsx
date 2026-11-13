import React, { useEffect, useState } from 'react';
import {
  FileCheck,
  Search,
  FileText,
  Eye,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VerificationRequest } from '../../types';
import { AdminConfirmDialog } from './AdminConfirmDialog';

export const AdminFarmVerification: React.FC = () => {
  const {
    documentVerificationRequests: verificationRequests,
    documentVerificationLoadState,
    documentVerificationLoadError,
    refreshDocumentVerificationRequests,
    reviewFarmerDocument,
    getFarmerDocumentSignedUrl,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewRefreshKey, setPreviewRefreshKey] = useState(0);

  const [actionModal, setActionModal] = useState<{
    type: 'approve' | 'reject' | 'request_info';
    request: VerificationRequest;
  } | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  const openActionModal = (type: 'approve' | 'reject' | 'request_info', request: VerificationRequest) => {
    setReviewError('');
    setActionModal({ type, request });
  };

  useEffect(() => {
    void refreshDocumentVerificationRequests();
    // Load once per admin screen mount; the explicit refresh button handles
    // later queue changes without causing a render loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPreviewUrl(null);
    setPreviewError('');
    setPreviewLoading(false);

    if (!selectedRequest?.storagePath) return;

    setPreviewLoading(true);
    void getFarmerDocumentSignedUrl(selectedRequest.storagePath)
      .then((url) => {
        if (cancelled) return;
        if (url) setPreviewUrl(url);
        else setPreviewError('A secure preview link could not be created. Please retry.');
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // Recreate the URL whenever a different stored document is opened or the
    // admin explicitly retries a failed/expired preview.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRequest?.id, selectedRequest?.storagePath, previewRefreshKey]);

  const documentTypes = [...new Set(verificationRequests.map((request) => request.documentType))];

  const filteredRequests = verificationRequests.filter(req => {
    const matchesSearch =
      req.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.farmOrCompanyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.documentNumber.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDocType = docTypeFilter === 'all' || req.documentType.includes(docTypeFilter);
    const matchesStatus = statusFilter === 'all' || req.status === statusFilter;

    return matchesSearch && matchesDocType && matchesStatus;
  });

  const handleConfirm = async (notes?: string): Promise<boolean> => {
    if (!actionModal || reviewSubmitting) return false;
    const { type, request } = actionModal;
    const nextStatus = type === 'approve'
      ? 'approved'
      : type === 'reject'
        ? 'rejected'
        : 'pending';
    const reviewNotes = type === 'request_info'
      ? notes || 'Please provide updated verification documents.'
      : notes;

    setReviewError('');
    setReviewSubmitting(true);
    try {
      const result = await reviewFarmerDocument(request.id, nextStatus, reviewNotes);
      if (!result.success) {
        setReviewError(result.error || 'The review status could not be updated. Please try again.');
        return false;
      }

      setActionModal(null);
      if (selectedRequest?.id === request.id) {
        setSelectedRequest(null);
      }
      return true;
    } finally {
      setReviewSubmitting(false);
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

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200">
            ⏳ {verificationRequests.filter(v => v.status === 'pending').length} Pending Audit
          </span>
          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
            ✓ {verificationRequests.filter(v => v.status === 'approved').length} Cleared
          </span>
          <button
            type="button"
            onClick={() => void refreshDocumentVerificationRequests()}
            disabled={documentVerificationLoadState === 'loading'}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 inline-flex items-center gap-1.5"
          >
            <RefreshCw size={13} className={documentVerificationLoadState === 'loading' ? 'animate-spin' : ''} />
            {documentVerificationLoadState === 'loading' ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
      </div>

      {documentVerificationLoadState === 'error' && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p className="font-bold">The document review queue could not be loaded.</p>
          <p className="mt-1 text-xs">{documentVerificationLoadError || 'Please check your connection and retry.'}</p>
          <button
            type="button"
            onClick={() => void refreshDocumentVerificationRequests()}
            className="mt-3 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white"
          >
            Retry queue lookup
          </button>
        </div>
      )}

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
            {documentTypes.map((type) => (
              <option key={type} value={type}>{type}</option>
            ))}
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
                    {documentVerificationLoadState === 'loading' ? (
                      <span className="inline-flex items-center gap-2 font-semibold">
                        <Loader2 size={16} className="animate-spin" />
                        Loading documents from secure storage…
                      </span>
                    ) : (
                      'No verification documents found matching your filter criteria.'
                    )}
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
                              onClick={() => openActionModal('approve', req)}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition-all"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => openActionModal('reject', req)}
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
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-3">
                <FileText className="w-12 h-12 text-amber-600 mx-auto" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{selectedRequest.documentFileName}</h4>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">Document ID: {selectedRequest.documentNumber}</p>
                </div>

                {previewLoading && (
                  <p className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                    <Loader2 size={14} className="animate-spin" />
                    Creating a private signed link…
                  </p>
                )}
                {previewError && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-rose-700">{previewError}</p>
                    <button
                      type="button"
                      onClick={() => setPreviewRefreshKey((key) => key + 1)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
                    >
                      <RefreshCw size={12} />
                      Retry secure preview
                    </button>
                  </div>
                )}
                {!previewLoading && !previewUrl && !previewError && (
                  <p className="text-xs font-semibold text-slate-500">
                    No secure file preview is available. Use refresh or ask the farmer to re-upload.
                  </p>
                )}

                {previewUrl && selectedRequest.mimeType?.startsWith('image/') && (
                  <img
                    src={previewUrl}
                    alt={selectedRequest.documentFileName}
                    className="mx-auto max-h-64 rounded-xl border border-slate-200 bg-white object-contain"
                  />
                )}
                {previewUrl && selectedRequest.mimeType === 'application/pdf' && (
                  <iframe
                    title={`Document preview: ${selectedRequest.documentFileName}`}
                    src={previewUrl}
                    className="h-64 w-full rounded-xl border border-slate-200 bg-white"
                  />
                )}
                {previewUrl && selectedRequest.mimeType !== 'application/pdf' && !selectedRequest.mimeType?.startsWith('image/') && (
                  <p className="text-xs font-semibold text-slate-600">
                    This file type cannot be previewed inline. Open or download the private signed link below.
                  </p>
                )}

                {previewUrl && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-800 border border-slate-200"
                    >
                      <ExternalLink size={13} />
                      Open private file
                    </a>
                    <a
                      href={previewUrl}
                      download={selectedRequest.documentFileName}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white"
                    >
                      <Download size={13} />
                      Download
                    </a>
                  </div>
                )}

                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Private bucket link · expires after 5 minutes
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Submission Timestamp</span>
                  <span className="font-bold text-slate-800">{selectedRequest.submittedAt}</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-slate-400 font-semibold block">Database Verification Status</span>
                  <span className="font-bold text-slate-800 capitalize">{selectedRequest.status}</span>
                </div>
              </div>

              {selectedRequest.rejectionReason && (
                <div className="p-3.5 bg-rose-50 rounded-xl border border-rose-200 text-xs text-rose-800">
                  <strong>Rejection Reason:</strong> {selectedRequest.rejectionReason}
                </div>
              )}

              {selectedRequest.status !== 'rejected' && selectedRequest.adminNotes && (
                <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900">
                  <strong>Reviewer Notes:</strong> {selectedRequest.adminNotes}
                </div>
              )}

              {/* Action Buttons inside inspector */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => openActionModal('request_info', selectedRequest)}
                  className="px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs rounded-xl transition-colors"
                >
                  Request Additional Docs
                </button>
                <button
                  onClick={() => openActionModal('reject', selectedRequest)}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs rounded-xl transition-colors"
                >
                  Reject Document
                </button>
                <button
                  onClick={() => openActionModal('approve', selectedRequest)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition-all"
                >
                  Approve Document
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
          onClose={() => {
            if (!reviewSubmitting) setActionModal(null);
          }}
          onConfirm={handleConfirm}
          isSubmitting={reviewSubmitting}
          errorMessage={reviewError}
          title={
            actionModal.type === 'approve'
              ? `Approve Verification: ${actionModal.request.userName}`
              : actionModal.type === 'reject'
              ? `Reject Verification: ${actionModal.request.userName}`
              : `Request Documentation: ${actionModal.request.userName}`
          }
          message={
            actionModal.type === 'approve'
              ? 'This records the document as approved in the database. It does not automatically grant the farmer a platform verification badge.'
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
