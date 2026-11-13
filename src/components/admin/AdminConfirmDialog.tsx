import React, { useState } from 'react';
import { AlertTriangle, X, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';

interface AdminConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Return false to keep the dialog open (for example after a failed save). */
  onConfirm: (reason?: string) => boolean | void | Promise<boolean | void>;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info' | 'success';
  requireReason?: boolean;
  reasonPlaceholder?: string;
  isSubmitting?: boolean;
  errorMessage?: string;
}

export const AdminConfirmDialog: React.FC<AdminConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm Action',
  cancelLabel = 'Cancel',
  variant = 'warning',
  requireReason = false,
  reasonPlaceholder = 'Please state the administrative reason for this action (logged in audit trail)...',
  isSubmitting = false,
  errorMessage = '',
}) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    if (requireReason && !reason.trim()) {
      setError('Reason is mandatory for this administrative action.');
      return;
    }
    setError('');
    try {
      const result = await onConfirm(reason.trim());
      if (result === false) return;
      setReason('');
    } catch (confirmError) {
      setError(confirmError instanceof Error
        ? confirmError.message
        : 'This action could not be completed. Please try again.');
    }
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          icon: <ShieldAlert className="w-6 h-6 text-rose-600" />,
          btn: 'bg-rose-600 hover:bg-rose-700 text-white',
          border: 'border-rose-100',
          bg: 'bg-rose-50',
        };
      case 'success':
        return {
          icon: <CheckCircle2 className="w-6 h-6 text-emerald-600" />,
          btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
          border: 'border-emerald-100',
          bg: 'bg-emerald-50',
        };
      case 'info':
        return {
          icon: <AlertTriangle className="w-6 h-6 text-blue-600" />,
          btn: 'bg-blue-600 hover:bg-blue-700 text-white',
          border: 'border-blue-100',
          bg: 'bg-blue-50',
        };
      case 'warning':
      default:
        return {
          icon: <AlertTriangle className="w-6 h-6 text-amber-600" />,
          btn: 'bg-amber-600 hover:bg-amber-700 text-white',
          border: 'border-amber-100',
          bg: 'bg-amber-50',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className={`p-5 flex items-start gap-4 ${styles.bg} border-b ${styles.border}`}>
          <div className="p-2 rounded-xl bg-white shadow-sm shrink-0">
            {styles.icon}
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-slate-900 leading-tight">{title}</h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">{message}</p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-white/50 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {requireReason && (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                Administrative Note / Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                value={reason}
                onChange={e => {
                  setReason(e.target.value);
                  if (error) setError('');
                }}
                rows={3}
                placeholder={reasonPlaceholder}
                className="w-full text-sm rounded-xl border border-slate-200 p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 resize-none bg-slate-50/50"
              />
              {error && <p className="text-xs text-rose-600 font-medium mt-1">{error}</p>}
            </div>
          )}
          {!requireReason && error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {error}
            </p>
          )}
          {errorMessage && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
              {errorMessage}
            </p>
          )}
          <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-2">
            <span className="font-semibold text-slate-700">Audit Notice:</span>
            All administrative actions are permanently logged with your ID and timestamp.
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200/70 rounded-xl transition-colors disabled:cursor-wait disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={isSubmitting}
            className={`px-5 py-2 text-sm font-semibold rounded-xl shadow-sm transition-all inline-flex items-center gap-2 disabled:cursor-wait disabled:opacity-60 ${styles.btn}`}
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Saving…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
