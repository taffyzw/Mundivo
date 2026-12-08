import React from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  DollarSign,
  Heart,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { VerificationBadge } from '../common/VerificationBadge';
import { InvestmentDisclaimer } from '../common/InvestmentDisclaimer';
import {
  ActivityList,
  CropCard,
  DashboardHero,
  KpiCard,
  SectionHeader,
} from './DashboardPrimitives';
import { AGRICULTURE_IMAGES, imageForCrop } from '../../lib/agricultureImages';

export const InvestorDashboard: React.FC = () => {
  const {
    currentUser,
    pledges,
    matches,
    opportunities,
    groupProjects,
    notifications,
    setActiveTab,
    setSelectedOpportunity,
    setSelectedGroupProject,
    isOnboardingComplete,
    markNotificationAsRead,
  } = useApp();

  const totalPledged = pledges.reduce((acc, pledge) => acc + pledge.amount, 0);
  const averageReturn = pledges.length > 0
    ? (pledges.reduce((acc, pledge) => acc + pledge.projectedReturnPercent, 0) / pledges.length).toFixed(1)
    : '0.0';
  const totalEstimatedProfit = pledges.reduce(
    (acc, pledge) => acc + pledge.amount * (pledge.projectedReturnPercent / 100),
    0,
  );
  const isVerified = currentUser.verificationStatus === 'verified' || currentUser.verified;
  const myNotifications = notifications.filter((notification) => notification.userId === currentUser.id);

  // Only recorded device-local interests are plotted. This is not a live
  // portfolio valuation and must not display an illustrative growth curve.
  const portfolioPerformance = pledges.length > 0
    ? [{
        month: 'Recorded',
        capitalDeployed: totalPledged,
        projectedPayout: totalPledged + totalEstimatedProfit,
      }]
    : [];

  const openProjects = groupProjects.filter((project) => project.status === 'OPEN').slice(0, 4);

  return (
    <div id="investor-dashboard-view" className="mx-auto w-full max-w-[1500px] space-y-6">
      <DashboardHero
        eyebrow="Investor workspace"
        title={`Portfolio overview, ${currentUser.name.split(' ')[0]}`}
        description="Recorded capital commitments, transparent project flow and verified farm partners."
        image={AGRICULTURE_IMAGES.farmland}
        badge={isVerified
          ? <VerificationBadge type="verified_investor" size="sm" />
          : <span className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">Verification pending</span>}
        actions={
          <button type="button" id="investor-discover-more-btn" onClick={() => setActiveTab('discover')} className="ui-btn ui-btn-accent">
            <Sparkles size={16} /> Discover New Farms
          </button>
        }
      />

      {!isOnboardingComplete() && (
        <button type="button" onClick={() => setActiveTab('onboarding-investor')} className="ui-card flex w-full items-center justify-between gap-3 p-4 text-left text-xs font-bold text-[var(--text-strong)]">
          Complete your investor profile to improve your farm matches
          <ArrowRight size={16} className="text-[var(--sage)]" />
        </button>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiCard label="Pledged Capital" value={`$${totalPledged.toLocaleString()}`} detail={`Across ${pledges.length} recorded interest(s)`} icon={DollarSign} />
        <KpiCard label="Projected ROI" value={`+${averageReturn}%`} detail={`Estimated profit +$${totalEstimatedProfit.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon={TrendingUp} tone="accent" />
        <KpiCard label="Farm Partners" value={matches.length} detail="Direct chat channels open" icon={Heart} />
        <KpiCard label="Accreditation" value={isVerified ? 'Verified' : 'Pending'} detail={isVerified ? 'KYC verification recorded' : 'KYC verification pending'} icon={ShieldCheck} tone={isVerified ? 'default' : 'warning'} />
      </div>

      <section>
        <SectionHeader eyebrow="Live opportunities" title="Open group projects" action={<button type="button" onClick={() => setActiveTab('group-projects')} className="text-xs font-bold text-[var(--sage)]">View all</button>} />
        {openProjects.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {openProjects.map((project) => (
              <button key={project.id} type="button" onClick={() => setSelectedGroupProject(project)} className="text-left">
                <CropCard name={project.projectName} image={imageForCrop(project.cropType)} meta={`${project.cropType || 'Crop project'} · $${project.fundingTarget.toLocaleString()} target`} />
              </button>
            ))}
          </div>
        ) : (
          <div className="ui-empty">No open group projects are available right now.</div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="ui-card p-5 sm:p-6">
          <SectionHeader eyebrow="Recorded performance" title="Capital deployed vs projected harvest return" />
          <p className="mb-3 text-[11px] text-[var(--text-muted)]">
            Based only on investment interests recorded on this device, not a live portfolio valuation.
          </p>
          <div className="h-64 w-full">
            {portfolioPerformance.length === 0 ? (
              <div className="ui-empty grid h-full place-items-center">
                No investment interest has been recorded yet. A performance chart will appear after you record an interest.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={portfolioPerformance}>
                  <defs>
                    <linearGradient id="payoutGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6F8B5E" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6F8B5E" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="capitalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C49A6C" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#C49A6C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} stroke="var(--border)" />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--text-muted)' }} stroke="var(--border)" tickFormatter={(value) => `$${value}`} />
                  <Tooltip
                    formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                    contentStyle={{ backgroundColor: 'var(--surface)', borderRadius: 16, borderColor: 'var(--border)', color: 'var(--text)', fontSize: 12 }}
                  />
                  <Area type="monotone" dataKey="projectedPayout" name="Projected Payout" stroke="#6F8B5E" strokeWidth={2.5} fillOpacity={1} fill="url(#payoutGrad)" />
                  <Area type="monotone" dataKey="capitalDeployed" name="Capital Pledged" stroke="#C49A6C" strokeWidth={2} fillOpacity={1} fill="url(#capitalGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        <section>
          <SectionHeader eyebrow="Latest" title="Recent activity" />
          <div className="ui-card p-5">
            <ActivityList
              notifications={myNotifications}
              emptyMessage="No investor activity has been recorded yet."
              onSelect={(notification) => {
                markNotificationAsRead(notification.id);
                if (notification.linkTab) setActiveTab(notification.linkTab);
              }}
            />
          </div>
        </section>
      </div>

      <section className="ui-card p-5 sm:p-6">
        <SectionHeader eyebrow="Commitments" title="Active investment pledges" action={<span className="text-xs text-[var(--text-muted)]">{pledges.length} records</span>} />
        {pledges.length > 0 ? (
          <div className="divide-y divide-[var(--border-subtle)]">
            {pledges.map((pledge) => (
              <div key={pledge.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-strong)]">{pledge.farmName}</h3>
                    <span className="ui-badge">{pledge.projectedReturnPercent}% projected ROI</span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Pledged {pledge.pledgeDate} · {pledge.durationMonths} month term
                  </p>
                  {pledge.notes && <p className="mt-1 text-[11px] italic text-[var(--text-muted)]">“{pledge.notes}”</p>}
                </div>
                <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <p className="ui-eyebrow">Pledge</p>
                    <p className="font-display text-base font-semibold text-[var(--text-strong)]">${pledge.amount.toLocaleString()} {pledge.currency}</p>
                  </div>
                  <span className="ui-badge">{pledge.status}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="ui-empty">No investment interests have been recorded yet.</div>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {opportunities.slice(0, 3).map((opportunity) => (
            <button key={opportunity.id} type="button" onClick={() => setSelectedOpportunity(opportunity)} className="ui-btn ui-btn-secondary">
              <BriefcaseBusiness size={14} /> View {opportunity.farmName}
            </button>
          ))}
        </div>
      </section>

      <InvestmentDisclaimer />
    </div>
  );
};
