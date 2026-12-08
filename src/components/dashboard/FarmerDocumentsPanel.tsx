import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  FARMER_DOCUMENT_ACCEPT,
  FARMER_DOCUMENT_MAX_BYTES,
  FARMER_DOCUMENT_SIGNED_URL_TTL_SECONDS,
  FARMER_DOCUMENT_TYPES,
  formatFarmerDocumentDate,
  formatFarmerDocumentSize,
  validateFarmerDocumentFile,
} from '../../lib/farmerDocuments';
import type { VerificationStatus } from '../../types';

const statusLabel: Record<VerificationStatus, string> = {
  verified: 'Verified',
  pending: 'Pending review',
  rejected: 'Rejected — action needed',
  unverified: 'Not verified',
};

const statusClasses: Record<VerificationStatus, string> = {
  verified: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  unverified: 'bg-stone-100 text-stone-700 border-stone-200',
};

const StatusIcon: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  if (status === 'verified') return <CheckCircle2 size={13} />;
  if (status === 'rejected') return <XCircle size={13} />;
  if (status === 'pending') return <Clock size={13} />;
  return <AlertCircle size={13} />;
};

export const FarmerDocumentsPanel: React.FC = () => {
  const {
    currentUser,
    currentRole,
    isAuthenticated,
    farmerProfile,
    farmerDocuments,
    farmerDocumentsLoadState,
    farmerDocumentsLoadError,
    refreshFarmerDocuments,
    uploadFarmerDocument,
    replaceFarmerDocument,
    deleteFarmerDocument,
    getFarmerDocumentSignedUrl,
  } = useApp();

  const [documentType, setDocumentType] = useState<string>(FARMER_DOCUMENT_TYPES[0]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const documents = farmerDocuments.length > 0
    ? farmerDocuments
    : farmerProfile?.documents || [];

  const documentOwnerId = farmerProfile?.userId
    || (isAuthenticated && currentRole === 'farmer' ? currentUser.id : null);

  useEffect(() => {
    if (documentOwnerId) {
      void refreshFarmerDocuments();
    }
    // The authenticated farmer identity is the trigger. Re-running for every
    // provider render would cause needless document queries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentOwnerId]);

  const handleFileSelection = (file: File | undefined) => {
    setFormError('');
    setSuccessMessage('');
    if (!file) {
      setSelectedFile(null);
      return;
    }
    try {
      validateFarmerDocumentFile(file);
      setSelectedFile(file);
    } catch (error) {
      setSelectedFile(null);
      setFormError(error instanceof Error ? error.message : 'That file could not be accepted.');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedFile || isUploading) return;

    setFormError('');
    setSuccessMessage('');
    setIsUploading(true);
    try {
      const result = await uploadFarmerDocument(selectedFile, documentType);
      if (result.success) {
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        setSuccessMessage(`${selectedFile.name} uploaded successfully. It is now pending Mundivo review.`);
      } else {
        setFormError(result.error || 'The document could not be uploaded.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleReplace = async (documentId: string, file: File | undefined) => {
    if (!file) return;
    setFormError('');
    setSuccessMessage('');
    try {
      validateFarmerDocumentFile(file);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'That replacement file could not be accepted.');
      return;
    }

    setReplacingId(documentId);
    try {
      const result = await replaceFarmerDocument(documentId, file);
      if (!result.success) {
        setFormError(result.error || 'The document could not be replaced.');
      } else {
        setSignedUrls((previous) => {
          const next = { ...previous };
          delete next[documentId];
          return next;
        });
        setSuccessMessage(`${file.name} replaced the previous file. The document is pending review again.`);
      }
    } finally {
      setReplacingId(null);
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!window.confirm('Remove this document? This permanently deletes the uploaded file and its verification record.')) {
      return;
    }
    setFormError('');
    setSuccessMessage('');
    setDeletingId(documentId);
    try {
      const result = await deleteFarmerDocument(documentId);
      if (!result.success) {
        setFormError(result.error || 'The document could not be removed.');
      } else {
        setSignedUrls((previous) => {
          const next = { ...previous };
          delete next[documentId];
          return next;
        });
        setSuccessMessage('Document and its stored file were removed.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleView = async (documentId: string, storagePath?: string) => {
    if (!storagePath) {
      setFormError('This document does not have a stored file yet.');
      return;
    }

    setFormError('');
    setSuccessMessage('');
    setOpeningId(documentId);
    try {
      const url = await getFarmerDocumentSignedUrl(storagePath);
      if (url) {
        setSignedUrls((previous) => ({ ...previous, [documentId]: url }));
      } else {
        setFormError('A secure link could not be created. Please refresh and try again.');
      }
    } finally {
      setOpeningId(null);
    }
  };

  const isRefreshing = farmerDocumentsLoadState === 'loading';

  return (
    <section className="rounded-[28px] border border-stone-200 bg-white p-5 sm:p-6 shadow-md space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-black text-[#1B3C2B] flex items-center gap-2">
            <ShieldCheck size={19} className="text-[#6F8B5E]" />
            Verification Documents
          </h3>
          <p className="mt-1 text-xs text-stone-500 font-medium">
            Files are private. Only you and authorised Mundivo reviewers can access them through short-lived links.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshFarmerDocuments()}
          disabled={isRefreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
          {isRefreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {farmerDocumentsLoadState === 'error' && (
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-black">Uploaded documents could not be loaded.</p>
          <p className="mt-1">{farmerDocumentsLoadError || 'Please check your connection and retry.'}</p>
          <button
            type="button"
            onClick={() => void refreshFarmerDocuments()}
            className="mt-3 rounded-lg bg-[#1B3C2B] px-3 py-2 text-xs font-bold text-white"
          >
            Retry document lookup
          </button>
        </div>
      )}

      <form onSubmit={(event) => void handleUpload(event)} className="rounded-[22px] border border-stone-200 bg-[#F7F2E7] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_auto] gap-3 md:items-end">
          <label className="space-y-1 text-xs font-bold text-stone-700">
            <span>Document type</span>
            <select
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              disabled={isUploading}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-xs font-semibold text-stone-800 outline-none focus:border-[#1B3C2B]"
            >
              {FARMER_DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-bold text-stone-700">
            <span>Choose a file</span>
            <input
              ref={fileInputRef}
              type="file"
              accept={FARMER_DOCUMENT_ACCEPT}
              disabled={isUploading}
              onChange={(event) => handleFileSelection(event.target.files?.[0])}
              className="block w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#E5E0CE] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#1B3C2B]"
            />
          </label>

          <button
            type="submit"
            disabled={!selectedFile || isUploading}
            className="inline-flex h-[38px] items-center justify-center gap-2 rounded-xl bg-[#1B3C2B] px-4 text-xs font-black text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {isUploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
        <p className="text-[11px] text-stone-500 font-medium">
          PDF, JPG, PNG, DOC, or DOCX. Maximum {Math.round(FARMER_DOCUMENT_MAX_BYTES / 1024 / 1024)} MB.
          Uploading does not verify a document; Mundivo review is still required.
        </p>
        {selectedFile && (
          <p className="text-[11px] text-[#1B3C2B] font-bold">
            Selected: {selectedFile.name} ({formatFarmerDocumentSize(selectedFile.size)})
          </p>
        )}
        {formError && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
            {formError}
          </p>
        )}
        {successMessage && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            {successMessage}
          </p>
        )}
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-black text-[#26332A]">Your uploaded documents</h4>
          <span className="text-[11px] font-bold text-stone-500">
            {documents.length} file{documents.length === 1 ? '' : 's'}
          </span>
        </div>

        {isRefreshing && documents.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-stone-300 p-6 text-xs font-semibold text-stone-500">
            <Loader2 size={15} className="animate-spin" />
            Loading your documents…
          </div>
        ) : documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-stone-300 p-6 text-center text-xs text-stone-500">
            No verification documents have been uploaded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {documents.map((document, index) => {
              const documentId = document.id || `legacy-${index}`;
              const canView = Boolean(document.storagePath);
              const isOpening = openingId === documentId;
              const isReplacing = replacingId === documentId;
              const isDeleting = deletingId === documentId;
              const signedUrl = signedUrls[documentId];

              return (
                <div key={documentId} className="rounded-[20px] border border-stone-200 bg-white p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <FileText size={15} className="shrink-0 text-[#1B3C2B]" />
                        <p className="truncate text-xs font-black text-[#26332A]">{document.name}</p>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-stone-500">
                        {document.type}
                        {document.uploadedAt ? ` · ${formatFarmerDocumentDate(document.uploadedAt)}` : ''}
                        {document.fileSizeBytes ? ` · ${formatFarmerDocumentSize(document.fileSizeBytes)}` : ''}
                      </p>
                      {document.status !== 'verified' && document.verificationNotes && (
                        <p className={`mt-2 rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                          document.status === 'rejected'
                            ? 'bg-rose-50 text-rose-800'
                            : 'bg-amber-50 text-amber-900'
                        }`}>
                          Reviewer notes: {document.verificationNotes}
                        </p>
                      )}
                    </div>

                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-black ${statusClasses[document.status]}`}>
                      <StatusIcon status={document.status} />
                      {statusLabel[document.status]}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleView(documentId, document.storagePath)}
                      disabled={!canView || isOpening}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isOpening ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
                      {isOpening ? 'Opening…' : 'View securely'}
                    </button>

                    {signedUrl && (
                      <>
                        <a
                          href={signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5E0CE] px-2.5 py-1.5 text-[11px] font-black text-[#1B3C2B]"
                        >
                          Open signed link
                        </a>
                        <span className="text-[10px] font-semibold text-stone-400">
                          Expires in {Math.round(FARMER_DOCUMENT_SIGNED_URL_TTL_SECONDS / 60)} min
                        </span>
                      </>
                    )}

                    {document.id && document.storagePath && (
                      <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 px-2.5 py-1.5 text-[11px] font-bold text-stone-700 hover:bg-stone-50 ${isReplacing ? 'cursor-wait opacity-60' : ''}`}>
                        {isReplacing ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                        {isReplacing ? 'Replacing…' : 'Replace'}
                        <input
                          type="file"
                          accept={FARMER_DOCUMENT_ACCEPT}
                          disabled={isReplacing}
                          onChange={(event) => {
                            void handleReplace(document.id as string, event.target.files?.[0]);
                            event.currentTarget.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    )}

                    {document.id && document.status !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(document.id as string)}
                        disabled={isDeleting}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
                      >
                        {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                        {isDeleting ? 'Removing…' : 'Remove'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
