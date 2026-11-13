import React from 'react';
import {
  TrendingUp,
  DollarSign,
  PieChart as PieIcon,
  ShieldCheck,
  Calendar,
  ExternalLink,
  ArrowRight,
  Sparkles,
  Heart,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { VerificationBadge } from '../common/VerificationBadge';
import { InvestmentDisclaimer } from '../common/InvestmentDisclaimer';

export const InvestorDashboard: React.FC = () => {
  const {
    currentUser,
    pledges,
    matches,
    opportunities,
    groupProjects,
    setActiveTab,
    setSelectedOpportunity,
    setSelectedGroupProject,
    isOnboardingComplete,
  } = useApp();

  const totalPledged = pledges.reduce((acc, p) => acc + p.amount, 0);
  const averageReturn = pledges.length > 0
    ? (pledges.reduce((acc, p) => acc + p.projectedReturnPercent, 0) / pledges.length).toFixed(1)
    : '0.0';

  const totalEstimatedProfit = pledges.reduce(
    (acc, p) => acc + p.amount * (p.projectedReturnPercent / 100),
    0
  );

  const isVerified = currentUser.verificationStatus === 'verified' || currentUser.verified;

  // Only plot recorded device-local interests. This is not a live portfolio
  // valuation and must not display an illustrative growth curve as real data.
  const portfolioPerformance = pledges.length > 0
    ? [{
        month: 'Recorded',
        capitalDeployed: totalPledged,
        projectedPayout: totalPledged + totalEstimatedProfit,
      }]
    : [];

  return (
    <div id="investor-dashboard-view" className="max-w-7xl mx-auto w-full p-3 sm:p-6 space-y-6">
      {/* Welcome Banner */}
      <div className="p-6 sm:p-8 rounded-[32px] bg-[#1B4332] text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-widest font-black text-[#E9EDC9]">
              Investor Portfolio Portal
            </span>
            {isVerified ? (
              <VerificationBadge type="verified_investor" size="sm" />
            ) : (
              <span className="inline-flex items-center rounded-full border border-[#E9EDC9]/40 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-[#E9EDC9]">
                Verification pending
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Portfolio Overview • {currentUser.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#F1F3EC]/90 max-w-xl font-medium">
            Monitor deployed capital, agricultural crop cycles, farmer partnerships, and projected yield returns.
          </p>
        </div>

        <button
          id="investor-discover-more-btn"
          onClick={() => setActiveTab('discover')}
          className="px-6 py-3.5 rounded-2xl bg-[#E07A5F] hover:bg-[#C15438] text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 transition-transform active:scale-95 shrink-0"
        >
          <Sparkles size={16} />
          <span>Discover New Farms</span>
        </button>
      </div>

      {/* 4 Stat Metrics Grid */}
      {!isOnboardingComplete() && (
        <button onClick={() => setActiveTab('onboarding-investor')} className="w-full p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left text-sm font-bold text-amber-900">
          Complete your investor profile to improve your farm matches →
        </button>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Total Pledged Capital
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#1B4332]">
            ${totalPledged.toLocaleString()}
          </div>
          <p className="text-[11px] text-stone-500 font-medium">Across {pledges.length} recorded interest(s) on this device</p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Weighted Projected ROI
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#E07A5F] flex items-center gap-1">
            <TrendingUp size={20} />
            <span>+{averageReturn}%</span>
          </div>
          <p className="text-[11px] text-stone-500 font-medium">Est. profit: +${totalEstimatedProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Matched Farm Partners
          </span>
          <div className="text-xl sm:text-2xl font-black text-[#2D312E]">
            {matches.length}
          </div>
          <p className="text-[11px] text-[#1B4332] font-bold">Direct chat channels open</p>
        </div>

        <div className="p-5 sm:p-6 rounded-[28px] bg-white border border-gray-200 shadow-md space-y-1">
          <span className="text-[11px] font-black uppercase tracking-wider text-stone-400">
            Accreditation & KYC
          </span>
          <div className={`text-sm sm:text-base font-black flex items-center gap-1.5 pt-1 ${isVerified ? 'text-[#8A5A2B]' : 'text-amber-700'}`}>
            <ShieldCheck size={18} className={isVerified ? 'text-[#D4A373]' : 'text-amber-500'} />
            <span>{isVerified ? 'Verified' : 'Not verified'}</span>
          </div>
          <p className="text-[11px] text-stone-500 font-medium">
            {isVerified ? 'KYC verification recorded' : 'KYC verification pending'}
          </p>
        </div>
      </div>

      <section className="p-5 sm:p-6 rounded-[32px] bg-white border border-gray-200 shadow-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-black text-[#1B4332]">Open Group Projects</h3>
          <button onClick={() => setActiveTab('group-projects')} className="text-xs font-black text-[#1B4332]">View all</button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groupProjects.filter((project) => project.status === 'OPEN').slice(0, 2).map((project) => (
            <div key={project.id} className="rounded-[24px] border border-stone-200 bg-stone-50 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-[#1B4332]">{project.cropType}</p>
                  <h4 className="mt-1 font-black text-[#2D312E]">{project.projectName}</h4>
                </div>
                <span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-[0.15em] ${
                  project.verificationStatus === 'approved'
                    ? 'bg-[#E9EDC9] text-[#1B4332]'
                    : 'bg-amber-50 text-amber-800'
                }`}>
                  {project.verificationStatus === 'approved' ? 'Verified' : 'Pending review'}
                </span>
              </div>
              <div className="mt-3 text-xs text-stone-600 space-y-1">
                <p>Target: ${project.fundingTarget.toLocaleString()}</p>
                <p>Committed: ${project.amountCommitted.toLocaleString()}</p>
                <p>Minimum: ${project.minimumContribution.toLocaleString()}</p>
              </div>
              <button onClick={() => setSelectedGroupProject(project)} className="mt-4 w-full rounded-xl bg-[#1B4332] px-3 py-2 text-xs font-black text-white">VIEW PROJECT</button>
            </div>
          ))}
        </div>
      </section>

      {/* Chart: Capital Growth & Projected Maturity Curve */}
      <div className="p-5 sm:p-6 rounded-[32px] bg-white border border-gray-200 shadow-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-[#1B4332]">
              Capital Deployed vs. Projected Harvest Return (USD)
            </h3>
            <p className="text-xs text-stone-500 font-medium">
              Based only on investment interests recorded on this device, not a live portfolio valuation.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <span className="flex items-center gap-1 text-[#1B4332]">
              <span className="w-3 h-3 rounded-full bg-[#1B4332] inline-block" />
              <span>Projected Payout</span>
            </span>
            <span className="flex items-center gap-1 text-stone-500">
              <span className="w-3 h-3 rounded-full bg-[#D4A373] inline-block" />
              <span>Principal Pledged</span>
            </span>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          {portfolioPerformance.length === 0 ? (
            <div className="grid h-full place-items-center rounded-2xl border border-dashed border-stone-200 bg-stone-50 px-4 text-center text-xs font-semibold text-stone-500">
              No investment interest has been recorded yet. A performance chart will appear after you record an interest.
            </div>
          ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={portfolioPerformance}>
              <defs>
                <linearGradient id="payoutGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1B4332" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#1B4332" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="capitalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4A373" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#D4A373" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#a8a29e" />
              <YAxis tick={{ fontSize: 12 }} stroke="#a8a29e" tickFormatter={(v) => `$${v}`} />
              <Tooltip
                formatter={(val: number) => [`$${val.toLocaleString()}`, '']}
                contentStyle={{ backgroundColor: '#fff', borderRadius: '16px', borderColor: '#e7e5e4', fontSize: '12px' }}
              />
              <Area
                type="monotone"
                dataKey="projectedPayout"
                name="Projected Payout"
                stroke="#1B4332"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#payoutGrad)"
              />
              <Area
                type="monotone"
                dataKey="capitalDeployed"
                name="Capital Pledged"
                stroke="#D4A373"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#capitalGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Pledges List Table */}
      <div className="p-5 sm:p-6 rounded-[32px] bg-white border border-gray-200 shadow-md space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-[#1B4332]">Active Investment Pledges</h3>
          <span className="text-xs text-stone-500 font-bold">{pledges.length} Records</span>
        </div>

        <div className="divide-y divide-gray-100 overflow-x-auto">
          {pledges.map((pledge) => (
            <div
              key={pledge.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-[#2D312E]">{pledge.farmName}</h4>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E9EDC9] text-[#1B4332] border border-[#81B29A]/40 text-[10px] font-black">
                    {pledge.projectedReturnPercent}% Projected ROI
                  </span>
                </div>
                <p className="text-xs text-stone-500 font-medium">
                  Pledged on {pledge.pledgeDate} • Term: {pledge.durationMonths} Months
                </p>
                {pledge.notes && <p className="text-xs text-stone-600 italic">"{pledge.notes}"</p>}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="text-right">
                  <span className="text-xs text-stone-400 font-bold block uppercase tracking-wider">Pledge Amount</span>
                  <span className="text-base font-black text-[#1B4332]">
                    ${pledge.amount.toLocaleString()} {pledge.currency}
                  </span>
                </div>

                <span className="px-3 py-1 rounded-full bg-[#F1F3EC] text-[#1B4332] font-black text-xs uppercase tracking-wider">
                  {pledge.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Safety & Legal Warning */}
      <InvestmentDisclaimer />
    </div>
  );
};
