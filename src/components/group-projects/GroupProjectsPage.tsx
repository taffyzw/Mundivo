import React, { useMemo, useState } from 'react';
import {
  Calendar,
  MapPin,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const emptyForm = {
  projectName: '',
  farmId: '',
  farmName: '',
  description: '',
  cropType: '',
  location: '',
  farmSize: 50,
  fundingTarget: 10000,
  minimumContribution: 500,
  maximumContribution: 2500,
  projectDuration: 9,
  expectedProduction: '',
  expectedRevenue: 15000,
  projectedInvestorReturn: 18,
  projectPhotos: '',
};

export const GroupProjectsPage: React.FC = () => {
  const {
    currentUser,
    currentRole,
    isAuthenticated,
    groupProjects,
    setSelectedGroupProject,
    createGroupProject,
  } = useApp();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const openProjects = useMemo(
    () => groupProjects.filter((project) => project.status === 'OPEN' && project.verificationStatus === 'approved'),
    [groupProjects]
  );

  const myProjects = useMemo(
    () => groupProjects.filter((project) => project.farmerId === currentUser.id),
    [groupProjects, currentUser.id]
  );

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.projectName.trim()) return;
    if (!form.description.trim()) return;
    if (!form.cropType.trim()) return;
    if (!form.location.trim()) return;
    if (!form.expectedProduction.trim()) return;
    if (form.fundingTarget < 1000) return;
    if (form.minimumContribution <= 0) return;

    setIsSubmitting(true);
    const normalizedPhotos = form.projectPhotos
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean);

    const result = await createGroupProject({
      farmId: form.farmId || 'farm_profile_default',
      farmName: form.farmName || 'My Farm',
      projectName: form.projectName,
      description: form.description,
      cropType: form.cropType,
      location: form.location,
      farmSize: Number(form.farmSize) || 1,
      fundingTarget: Number(form.fundingTarget),
      minimumContribution: Number(form.minimumContribution),
      maximumContribution: Number(form.maximumContribution) || undefined,
      projectDuration: Number(form.projectDuration),
      expectedProduction: form.expectedProduction,
      expectedRevenue: Number(form.expectedRevenue),
      projectedInvestorReturn: Number(form.projectedInvestorReturn),
      images: normalizedPhotos.length ? normalizedPhotos : undefined,
      projectPhotos: normalizedPhotos,
    });
    setIsSubmitting(false);

    if (result.success) {
      setShowCreateForm(false);
      setForm(emptyForm);
    }
  };

  return (
    <div id="group-projects-page" className="max-w-7xl mx-auto w-full p-3 sm:p-6 space-y-6">
      <div className="rounded-[32px] bg-[#1B3C2B] text-white p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#E5E0CE]">Group Projects</p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-black">Collective farm funding for verified Zimbabwean projects</h1>
            <p className="mt-2 text-sm text-[#EFEADF]/85 max-w-2xl">
              Multiple investors can record investment commitments toward a single farm project. This MVP tracks commitments only and does not process payment transfers.
            </p>
          </div>
          {isAuthenticated && currentRole === 'farmer' && (
            <button
              type="button"
              onClick={() => setShowCreateForm((open) => !open)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#B65C45] px-5 py-3 text-xs font-black text-white shadow-md"
            >
              <Plus size={16} />
              {showCreateForm ? 'Close form' : 'Create Group Project'}
            </button>
          )}
        </div>
      </div>

      {isAuthenticated && currentRole === 'farmer' && showCreateForm && (
        <form onSubmit={handleCreate} className="rounded-[32px] border border-stone-200 bg-white p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#1B3C2B]">Create Project</p>
              <h2 className="text-xl font-black text-[#26332A]">New Group Project</h2>
            </div>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-amber-700">Submitted for review</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Project name
              <input value={form.projectName} onChange={(e) => setForm({ ...form, projectName: e.target.value })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Summer Maize Expansion" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Farm name
              <input value={form.farmName} onChange={(e) => setForm({ ...form, farmName: e.target.value })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Green Valley Commercial Farm" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs font-bold uppercase text-stone-700">
              Description
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Describe the production plan and financing need." />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Crop / livestock
              <input value={form.cropType} onChange={(e) => setForm({ ...form, cropType: e.target.value })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Maize" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Location
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="Bindura, Zimbabwe" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Farm size (ha)
              <input type="number" min={1} value={form.farmSize} onChange={(e) => setForm({ ...form, farmSize: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Funding target (USD)
              <input type="number" min={1000} value={form.fundingTarget} onChange={(e) => setForm({ ...form, fundingTarget: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Minimum investment
              <input type="number" min={1} value={form.minimumContribution} onChange={(e) => setForm({ ...form, minimumContribution: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Maximum investment
              <input type="number" min={1} value={form.maximumContribution} onChange={(e) => setForm({ ...form, maximumContribution: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Project duration (months)
              <input type="number" min={1} value={form.projectDuration} onChange={(e) => setForm({ ...form, projectDuration: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Expected production
              <input value={form.expectedProduction} onChange={(e) => setForm({ ...form, expectedProduction: e.target.value })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="420 metric tonnes" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Expected revenue (USD)
              <input type="number" min={0} value={form.expectedRevenue} onChange={(e) => setForm({ ...form, expectedRevenue: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="space-y-1 text-xs font-bold uppercase text-stone-700">
              Projected return (%)
              <input type="number" min={1} value={form.projectedInvestorReturn} onChange={(e) => setForm({ ...form, projectedInvestorReturn: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" />
            </label>
            <label className="md:col-span-2 space-y-1 text-xs font-bold uppercase text-stone-700">
              Project photos (comma-separated image URLs)
              <textarea value={form.projectPhotos} onChange={(e) => setForm({ ...form, projectPhotos: e.target.value })} rows={2} className="mt-1 w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-900" placeholder="https://...,https://..." />
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={isSubmitting} className="rounded-xl bg-[#1B3C2B] px-5 py-3 text-sm font-black text-white disabled:opacity-60">
              {isSubmitting ? 'Submitting…' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      )}

      {isAuthenticated && currentRole === 'farmer' && myProjects.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black text-[#1B3C2B]">My Group Projects</h2>
            <span className="text-xs font-bold text-stone-500">{myProjects.length} projects</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myProjects.map((project) => {
              const progress = project.fundingTarget > 0
                ? Math.min(100, Math.round((project.amountCommitted / project.fundingTarget) * 100))
                : 0;
              return (
                <div key={project.id} className="rounded-[28px] border border-stone-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1B3C2B]">{project.cropType}</p>
                      <h3 className="mt-1 text-lg font-black text-[#26332A]">{project.projectName}</h3>
                    </div>
                    <span className="rounded-full bg-[#E5E0CE] px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.15em] text-[#1B3C2B]">{project.status}</span>
                  </div>
                  <div className="mt-4 flex items-center gap-2 text-xs text-stone-500"><MapPin size={14} /> {project.location}</div>
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                      <span>${project.amountCommitted.toLocaleString()} committed</span>
                      <span>{progress}% funded</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#1B3C2B]" style={{ width: `${progress}%` }} /></div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-stone-600">
                    <div className="rounded-xl bg-stone-100 p-2"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Target</span><b className="text-[#1B3C2B]">${project.fundingTarget.toLocaleString()}</b></div>
                    <div className="rounded-xl bg-stone-100 p-2"><span className="block text-[10px] uppercase tracking-[0.16em] text-stone-500">Investors</span><b className="text-[#1B3C2B]">{project.numberOfInvestors}</b></div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#1B3C2B]">
            {currentRole === 'farmer' ? 'Open Group Projects' : 'Available Group Projects'}
          </h2>
          <span className="text-xs font-bold text-stone-500">{openProjects.length} open</span>
        </div>

        {openProjects.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500">
            No verified group projects are open for investment commitments right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {openProjects.map((project) => {
              const progress = project.fundingTarget > 0
                ? Math.min(100, Math.round((project.amountCommitted / project.fundingTarget) * 100))
                : 0;
              const remaining = Math.max(project.fundingTarget - project.amountCommitted, 0);

              return (
                <article key={project.id} className="overflow-hidden rounded-[30px] border border-stone-200 bg-white shadow-sm">
                  <img src={project.images?.[0] || '/images/zimbabwe/farm-landscape.svg'} alt={project.projectName} className="h-48 w-full object-cover" />
                  <div className="p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#1B3C2B]">{project.cropType}</p>
                        <h3 className="mt-1 text-lg font-black text-[#26332A]">{project.projectName}</h3>
                      </div>
                      {project.demoData ? (
                        <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-black text-sky-800">DEMO SAMPLE</span>
                      ) : (
                        <div className="flex items-center gap-1 rounded-full bg-[#E5E0CE] px-2 py-1 text-[10px] font-black text-[#1B3C2B]">
                          <ShieldCheck size={12} /> Verified
                        </div>
                      )}
                    </div>

                    <div className="space-y-1 text-xs text-stone-600">
                      <div className="flex items-center gap-1"><MapPin size={12} /> {project.location}</div>
                      <div className="flex items-center gap-1"><Users size={12} /> {project.numberOfInvestors} investors</div>
                      <div className="flex items-center gap-1"><Calendar size={12} /> {project.projectDuration} months</div>
                    </div>

                    <p className="text-sm text-stone-600 line-clamp-3">{project.description}</p>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-stone-600">
                        <span>${project.amountCommitted.toLocaleString()} committed</span>
                        <span>{progress}% funded</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-stone-100"><div className="h-full rounded-full bg-[#1B3C2B]" style={{ width: `${progress}%` }} /></div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-stone-600">
                      <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Target</span><b className="text-[#1B3C2B]">${project.fundingTarget.toLocaleString()}</b></div>
                      <div className="rounded-xl bg-stone-100 p-2.5"><span className="block text-[10px] uppercase tracking-[0.14em] text-stone-500">Remaining</span><b className="text-[#1B3C2B]">${remaining.toLocaleString()}</b></div>
                    </div>

                    <div className="flex items-center justify-between text-xs font-bold text-[#1B3C2B]">
                      <span>Min. ${project.minimumContribution.toLocaleString()}</span>
                      <span>{project.projectedInvestorReturn}% return</span>
                    </div>

                    <div className="flex gap-2 pt-1">
                      <button type="button" onClick={() => setSelectedGroupProject(project)} className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs font-black text-[#1B3C2B]">VIEW PROJECT</button>
                      <button type="button" onClick={() => setSelectedGroupProject(project)} className="flex-1 rounded-xl bg-[#1B3C2B] px-3 py-2 text-xs font-black text-white">JOIN PROJECT</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
