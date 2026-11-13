import React, { useState } from 'react';
import { X, Flag, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ReportModal: React.FC = () => {
  const { isReportModalOpen, setIsReportModalOpen, reportTarget, submitReport } = useApp();
  const [reason, setReason] = useState<string>('Misleading Yields');
  const [description, setDescription] = useState<string>('');

  if (!isReportModalOpen || !reportTarget) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitReport(reason as any, description);
    setDescription('');
  };

  return (
    <div
      id="report-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
    >
      <div
        id="report-modal-content"
        className="w-full max-w-md bg-white rounded-[32px] shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200 bg-[#F8F9F4]">
          <div className="flex items-center gap-2 text-[#E07A5F] font-black">
            <Flag size={18} />
            <span>Report Content or Activity</span>
          </div>
          <button
            id="close-report-modal-btn"
            onClick={() => setIsReportModalOpen(false)}
            className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3.5 bg-[#F8F9F4] rounded-2xl border border-gray-200 text-xs sm:text-sm text-stone-700 font-medium">
            Reporting: <span className="font-black text-[#1B4332]">{reportTarget.name}</span>{' '}
            <span className="text-stone-500 capitalize">({reportTarget.type})</span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-black text-stone-700 uppercase tracking-wider">
              Reason for Report
            </label>
            <select
              id="report-reason-select"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm font-bold text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-[#1B4332]"
            >
              <option value="Misleading Yields">Misleading Yields / Unrealistic Returns</option>
              <option value="Suspected Fraud">Suspected Fraud / Unverified Land</option>
              <option value="Damaged/Fake Product">Damaged, Expired or Fake Product</option>
              <option value="Inappropriate Content">Inappropriate Content or Language</option>
              <option value="Unresponsive Seller">Unresponsive Seller / Broken Promise</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-black text-stone-700 uppercase tracking-wider">
              Additional Details (Optional)
            </label>
            <textarea
              id="report-details-textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe why this listing or user violates Mundivo safety standards..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F8F9F4] text-xs sm:text-sm font-medium text-stone-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[#1B4332] resize-none"
            />
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-50 border border-rose-100 text-rose-800 text-xs font-medium">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <p>
              Reports are audited by the Mundivo compliance team. Verified infractions result in immediate delisting and account suspension.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              id="cancel-report-btn"
              onClick={() => setIsReportModalOpen(false)}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-600 hover:text-stone-900 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              id="submit-report-btn"
              className="px-5 py-2.5 text-xs sm:text-sm font-black text-white bg-[#E07A5F] hover:bg-[#c9664e] rounded-xl shadow-xs transition-colors"
            >
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
