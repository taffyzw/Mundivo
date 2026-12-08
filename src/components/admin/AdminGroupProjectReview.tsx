import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AdminGroupProjectReview: React.FC = () => {
  const { groupProjects, reviewGroupProject } = useApp();
  const [rejectionReason, setRejectionReason] = useState<Record<string, string>>({});

  const pendingProjects = groupProjects.filter((project) => project.verificationStatus === 'pending');

  const handleAction = async (projectId: string, status: 'approved' | 'rejected') => {
    const reason = rejectionReason[projectId] || '';
    await reviewGroupProject(projectId, status, reason);
  };

  if (pendingProjects.length === 0) {
    return (
      <div className="rounded-[28px] border border-stone-200 bg-white p-8 text-center text-sm text-stone-500">
        There are no projects pending review.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pendingProjects.map((project) => (
        <div key={project.id} className="rounded-[30px] border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#1B3C2B]">{project.cropType}</p>
              <h3 className="mt-1 text-xl font-black text-[#26332A]">{project.projectName}</h3>
              <p className="mt-1 text-sm text-stone-600">{project.location}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => handleAction(project.id, 'approved')} className="inline-flex items-center gap-2 rounded-xl bg-[#1B3C2B] px-4 py-2 text-xs font-black text-white"><CheckCircle2 size={14} /> APPROVE PROJECT</button>
              <button type="button" onClick={() => handleAction(project.id, 'rejected')} className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-black text-rose-700"><XCircle size={14} /> REJECT PROJECT</button>
            </div>
          </div>

          <p className="mt-4 text-sm text-stone-700">{project.description}</p>

          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-stone-600">
            <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Target</span><b className="text-[#1B3C2B]">${project.fundingTarget.toLocaleString()}</b></div>
            <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Min</span><b className="text-[#1B3C2B]">${project.minimumContribution.toLocaleString()}</b></div>
            <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Duration</span><b className="text-[#1B3C2B]">{project.projectDuration} months</b></div>
            <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Return</span><b className="text-[#1B3C2B]">{project.projectedInvestorReturn}%</b></div>
          </div>

          <label className="mt-4 block text-xs font-bold uppercase text-stone-700">
            Rejection reason
            <textarea value={rejectionReason[project.id] || ''} onChange={(e) => setRejectionReason((prev) => ({ ...prev, [project.id]: e.target.value }))} rows={2} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Provide a rejection reason if declining the project." />
          </label>
        </div>
      ))}
    </div>
  );
};
