import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, DollarSign, MapPin, ShieldCheck, Users, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const GroupProjectDetailModal: React.FC = () => {
  const { selectedGroupProject, setSelectedGroupProject, commitToGroupProject, currentUser, currentRole, isAuthenticated, setIsAuthModalOpen } = useApp();
  const [joinAmount, setJoinAmount] = useState(1000);
  const [isReviewing, setIsReviewing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const remaining = useMemo(() => {
    if (!selectedGroupProject) return 0;
    return Math.max(selectedGroupProject.fundingTarget - selectedGroupProject.amountCommitted, 0);
  }, [selectedGroupProject]);

  const progress = useMemo(() => {
    if (!selectedGroupProject || selectedGroupProject.fundingTarget <= 0) return 0;
    return Math.min(100, Math.round((selectedGroupProject.amountCommitted / selectedGroupProject.fundingTarget) * 100));
  }, [selectedGroupProject]);

  if (!selectedGroupProject) return null;

  const handleCommit = async () => {
    if (!selectedGroupProject) return;
    setIsSubmitting(true);
    const result = await commitToGroupProject(selectedGroupProject.id, Number(joinAmount) || 0);
    setIsSubmitting(false);
    if (result.success) {
      setSelectedGroupProject(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10261c]/75 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-[32px] bg-white shadow-2xl">
        <div className="relative">
          <button type="button" onClick={() => setSelectedGroupProject(null)} className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-stone-700 shadow-sm">
            <X size={18} />
          </button>
          <img src={selectedGroupProject.images?.[0] || '/images/zimbabwe/farm-landscape.svg'} alt={selectedGroupProject.projectName} className="h-64 w-full object-cover" />
        </div>

        {isReviewing ? (
          <div className="space-y-6 p-6 sm:p-8">
            <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-5">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-amber-700">Commitment record only</p>
              <h2 className="mt-2 text-2xl font-black text-[#1B4332]">You are making an investment commitment of ${Number(joinAmount).toLocaleString()} to this project.</h2>
              <p className="mt-3 text-sm text-stone-700">THIS IS A COMMITMENT RECORD ONLY. NO MONEY HAS BEEN TRANSFERRED.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-stone-600">
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500">Project</span><b className="text-[#1B4332]">{selectedGroupProject.projectName}</b></div>
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.2em] text-stone-500">Remaining</span><b className="text-[#1B4332]">${remaining.toLocaleString()}</b></div>
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-3">
              <button type="button" onClick={() => setIsReviewing(false)} className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-black text-[#1B4332]">Back</button>
              <button type="button" disabled={isSubmitting} onClick={handleCommit} className="rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-black text-white disabled:opacity-60">
                {isSubmitting ? 'Confirming…' : 'CONFIRM COMMITMENT'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-[#1B4332]">
                  <ShieldCheck size={14} />
                  {selectedGroupProject.verificationStatus === 'approved'
                    ? (selectedGroupProject.verificationBadge || 'Verified project')
                    : 'Verification pending'}
                </div>
                <h2 className="mt-2 text-2xl font-black text-[#2D312E]">{selectedGroupProject.projectName}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-stone-600">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {selectedGroupProject.location}</span>
                  <span className="flex items-center gap-1"><Users size={12} /> {selectedGroupProject.numberOfInvestors} investors</span>
                  <span className="flex items-center gap-1"><Calendar size={12} /> {selectedGroupProject.projectDuration} months</span>
                </div>
              </div>
              <div className="rounded-2xl bg-[#E9EDC9] px-3 py-2 text-right">
                <div className="text-[10px] uppercase tracking-[0.2em] text-[#1B4332]">Projected return</div>
                <div className="text-lg font-black text-[#1B4332]">{selectedGroupProject.projectedInvestorReturn}%</div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.15em] text-stone-500">Target</span><b className="text-[#1B4332]">${selectedGroupProject.fundingTarget.toLocaleString()}</b></div>
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.15em] text-stone-500">Committed</span><b className="text-[#1B4332]">${selectedGroupProject.amountCommitted.toLocaleString()}</b></div>
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.15em] text-stone-500">Remaining</span><b className="text-[#1B4332]">${remaining.toLocaleString()}</b></div>
              <div className="rounded-2xl bg-stone-100 p-4"><span className="block text-[10px] uppercase tracking-[0.15em] text-stone-500">Min. contribution</span><b className="text-[#1B4332]">${selectedGroupProject.minimumContribution.toLocaleString()}</b></div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                <span>Funding progress</span>
                <span>{progress}%</span>
              </div>
              <div className="h-3 rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#1B4332]" style={{ width: `${progress}%` }} /></div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-5">
                <div>
                  <p className="text-[11px] font-black uppercase tracking-[0.18em] text-stone-500">Project summary</p>
                  <p className="mt-2 text-sm leading-relaxed text-stone-700">{selectedGroupProject.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-stone-700">
                  <div className="rounded-2xl border border-stone-200 p-4"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Crop / livestock</span><b className="text-[#1B4332]">{selectedGroupProject.cropType}</b></div>
                  <div className="rounded-2xl border border-stone-200 p-4"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Expected production</span><b className="text-[#1B4332]">{selectedGroupProject.expectedProduction}</b></div>
                  <div className="rounded-2xl border border-stone-200 p-4"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Duration</span><b className="text-[#1B4332]">{selectedGroupProject.projectDuration} months</b></div>
                  <div className="rounded-2xl border border-stone-200 p-4"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Maximum</span><b className="text-[#1B4332]">${selectedGroupProject.maximumContribution?.toLocaleString() ?? 'N/A'}</b></div>
                </div>
              </div>

              <div className="rounded-[28px] border border-stone-200 bg-[#F8F9F4] p-5">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-stone-500">Join project</p>
                <h3 className="mt-2 text-xl font-black text-[#2D312E]">Investment Commitment</h3>

                <label className="mt-4 block text-xs font-bold uppercase text-stone-700">
                  Contribution amount (USD)
                  <input
                    type="number"
                    min={selectedGroupProject.minimumContribution}
                    max={Math.min(remaining, selectedGroupProject.maximumContribution || remaining)}
                    value={joinAmount}
                    onChange={(e) => setJoinAmount(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white p-3 text-lg font-black text-[#1B4332]"
                  />
                </label>

                <div className="mt-4 rounded-2xl border border-stone-200 bg-white p-3 text-xs text-stone-600">
                  <div className="flex items-center justify-between"><span>Minimum</span><b>${selectedGroupProject.minimumContribution.toLocaleString()}</b></div>
                  <div className="flex items-center justify-between mt-1"><span>Remaining</span><b>${remaining.toLocaleString()}</b></div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!isAuthenticated || !currentUser.id || currentUser.id === 'guest') {
                      setIsAuthModalOpen(true);
                      return;
                    }
                    setIsReviewing(true);
                  }}
                  disabled={isAuthenticated && currentRole !== 'investor'}
                  className="mt-5 w-full rounded-xl bg-[#E07A5F] px-4 py-3 text-sm font-black text-white disabled:opacity-60"
                >
                  JOIN PROJECT
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
