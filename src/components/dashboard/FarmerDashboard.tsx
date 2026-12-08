import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bot,
  CheckCircle2,
  DollarSign,
  Heart,
  Package,
  Plus,
  RefreshCw,
  Sprout,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VerificationBadge } from '../common/VerificationBadge';
import { FarmerDocumentsPanel } from './FarmerDocumentsPanel';
import {
  ActivityList,
  CropCard,
  DashboardHero,
  KpiCard,
  SectionHeader,
} from './DashboardPrimitives';
import { AGRICULTURE_IMAGES, imageForCrop } from '../../lib/agricultureImages';
import { SUGGESTED_FARM_AI_QUESTIONS } from '../../data/mockData';

export const FarmerDashboard: React.FC = () => {
  const {
    currentUser,
    opportunities,
    products,
    matches,
    groupProjects,
    notifications,
    farmerDocuments,
    setActiveTab,
    setSelectedOpportunity,
    setIsProductUploadOpen,
    deleteProduct,
    isOnboardingComplete,
    farmerProfile,
    farmerProfileLoadState,
    farmerProfileLoadError,
    retryFarmerProfileLoad,
    markNotificationAsRead,
  } = useApp();

  const onboardingFlagComplete = isOnboardingComplete();
  const missingFarmWithCompleteFlag =
    onboardingFlagComplete &&
    (farmerProfileLoadState === 'not_found' || farmerProfileLoadState === 'inconsistent');
  const loadedProfileWithIncompleteFlag =
    Boolean(farmerProfile) && farmerProfileLoadState === 'loaded' && !onboardingFlagComplete;
  const isRetryingFarmLookup = farmerProfileLoadState === 'loading';

  const myOpportunities = opportunities.filter((o) => o.farmerId === currentUser.id);
  const myProducts = products.filter((p) => p.farmerId === currentUser.id);
  const myProjects = groupProjects.filter((project) => project.farmerId === currentUser.id);
  const myNotifications = notifications.filter((notification) => notification.userId === currentUser.id);
  const crops = farmerProfile?.crops ?? [];
  const livestock = farmerProfile?.livestock ?? [];

  const totalFundingGoal = myOpportunities.reduce((acc, o) => acc + o.fundingRequired, 0);
  const totalRaised = myOpportunities.reduce((acc, o) => acc + o.amountRaised, 0);
  const averageFundedPercent = totalFundingGoal > 0 ? Math.round((totalRaised / totalFundingGoal) * 100) : 0;
  const isVerified = currentUser.verificationStatus === 'verified' || currentUser.verified;

  const recordTasks = [
    ...(!onboardingFlagComplete && farmerProfileLoadState === 'not_found'
      ? [{ label: 'Complete your farm setup', detail: 'Add the farm identity and location.', action: () => setActiveTab('onboarding-farmer') }]
      : []),
    ...(farmerProfile && !farmerProfile.landTenure
      ? [{ label: 'Record land tenure', detail: 'Add tenure details to strengthen verification.', action: () => setActiveTab('profile') }]
      : []),
    ...(farmerDocuments.length === 0
      ? [{ label: 'Upload verification documents', detail: 'Supporting records improve investor confidence.', action: () => setActiveTab('profile') }]
      : []),
    ...(myProducts.length === 0
      ? [{ label: 'List your first product', detail: 'Reach buyers directly through the Farm Market.', action: () => setIsProductUploadOpen(true) }]
      : []),
  ];

  return (
    <div id="farmer-dashboard-view" className="mx-auto w-full max-w-[1500px] space-y-6">
      <DashboardHero
        eyebrow="Farmer workspace"
        title={`Welcome back, ${currentUser.name}`}
        description="Your farm record, financing rounds, investor matches and market listings in one place."
        image={AGRICULTURE_IMAGES.maizeHero}
        badge={isVerified
          ? <VerificationBadge type="verified_farmer" size="sm" />
          : <span className="rounded-full border border-white/30 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">Verification pending</span>}
        actions={
          <>
            <button type="button" id="farmer-ask-ai-btn" onClick={() => setActiveTab('farm-ai')} className="ui-btn border-white/25 bg-white/10 text-white hover:bg-white/20">
              <Bot size={16} /> Consult Mundi
            </button>
            <button type="button" id="farmer-add-produce-btn" onClick={() => setIsProductUploadOpen(true)} className="ui-btn ui-btn-accent">
              <Plus size={16} /> List New Products
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <KpiCard label="Capital Raised" value={`$${totalRaised.toLocaleString()}`} detail={`Goal $${totalFundingGoal.toLocaleString()} · ${averageFundedPercent}% funded`} icon={DollarSign} />
        <KpiCard label="Investor Matches" value={matches.length} detail="Mutual interest confirmed" icon={Heart} />
        <KpiCard label="Market Listings" value={myProducts.length} detail="Live products in the Farm Market" icon={Package} />
        <KpiCard
          label="Land Tenure"
          value={farmerProfile?.landTenure ?? 'Not recorded'}
          detail={farmerProfileLoadState === 'error' ? 'Could not verify saved farm details' : farmerProfile?.location || 'Add your farm location in your profile'}
          icon={Sprout}
          tone={farmerProfile?.landTenure ? 'default' : 'warning'}
        />
      </div>

      {(isRetryingFarmLookup || farmerProfileLoadState === 'error' || missingFarmWithCompleteFlag || loadedProfileWithIncompleteFlag) && (
        <div className={`ui-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
          farmerProfileLoadState === 'error' || missingFarmWithCompleteFlag || loadedProfileWithIncompleteFlag
            ? 'border-[var(--clay)]' : ''
        }`} role="status">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--clay)]" />
            <div className="text-xs">
              {isRetryingFarmLookup && <p className="font-bold text-[var(--text-strong)]">Checking saved farm details…</p>}
              {farmerProfileLoadState === 'error' && (
                <>
                  <p className="font-bold text-[var(--text-strong)]">We could not verify your saved farm details.</p>
                  {farmerProfileLoadError && <p className="mt-1 text-[var(--text-muted)]">{farmerProfileLoadError}</p>}
                </>
              )}
              {missingFarmWithCompleteFlag && (
                <p className="font-bold text-[var(--text-strong)]">Your account and farm records are out of sync. Retry the lookup before contacting support.</p>
              )}
              {loadedProfileWithIncompleteFlag && (
                <p className="font-bold text-[var(--text-strong)]">Your farm details are loaded; retry to synchronize the onboarding flag.</p>
              )}
            </div>
          </div>
          {(farmerProfileLoadState === 'error' || missingFarmWithCompleteFlag || loadedProfileWithIncompleteFlag) && (
            <button
              type="button"
              onClick={() => void retryFarmerProfileLoad()}
              disabled={isRetryingFarmLookup}
              className="ui-btn ui-btn-secondary self-start disabled:opacity-60"
            >
              <RefreshCw size={14} className={isRetryingFarmLookup ? 'animate-spin' : ''} />
              {isRetryingFarmLookup ? 'Checking…' : 'Retry farm lookup'}
            </button>
          )}
        </div>
      )}

      {!onboardingFlagComplete && farmerProfileLoadState === 'not_found' && !missingFarmWithCompleteFlag && (
        <button type="button" onClick={() => setActiveTab('onboarding-farmer')} className="ui-card flex w-full items-center justify-between gap-3 p-4 text-left text-xs font-bold text-[var(--text-strong)]">
          Complete your farm setup to unlock your full farmer profile
          <ArrowRight size={16} className="text-[var(--sage)]" />
        </button>
      )}

      <section>
        <SectionHeader
          eyebrow="From your farm record"
          title="Crops & livestock"
          action={<button type="button" onClick={() => setActiveTab('profile')} className="text-xs font-bold text-[var(--sage)]">Edit farm record</button>}
        />
        {crops.length + livestock.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {crops.map((crop) => (
              <CropCard key={crop} name={crop} image={imageForCrop(crop)} meta={farmerProfile?.province || farmerProfile?.location || 'Farm record'} />
            ))}
            {livestock.map((animal) => (
              <CropCard key={animal} name={animal} image={imageForCrop(animal)} meta="Livestock from your farm record" />
            ))}
          </div>
        ) : (
          <div className="ui-empty">No crops or livestock have been recorded in your farm profile yet.</div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <SectionHeader eyebrow="Financing performance" title="Investment campaigns" action={<button type="button" onClick={() => setActiveTab('discover')} className="flex items-center gap-1 text-xs font-bold text-[var(--sage)]">Explore live deck <ArrowRight size={14} /></button>} />
          {myOpportunities.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {myOpportunities.map((opportunity) => {
                const pct = opportunity.fundingRequired > 0
                  ? Math.min(100, Math.round((opportunity.amountRaised / opportunity.fundingRequired) * 100))
                  : 0;
                return (
                  <button key={opportunity.id} type="button" onClick={() => setSelectedOpportunity(opportunity)} className="ui-card p-5 text-left">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="ui-badge">{opportunity.category}</span>
                        <h3 className="mt-2 truncate text-sm font-bold text-[var(--text-strong)]">{opportunity.farmName}</h3>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">{opportunity.location}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--clay)_12%,transparent)] px-2.5 py-1 text-[11px] font-bold text-[var(--clay)]">
                        {opportunity.projectedReturnPercent}% return
                      </span>
                    </div>
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between text-[11px] font-bold">
                        <span className="text-[var(--text)]">${opportunity.amountRaised.toLocaleString()} raised</span>
                        <span className="text-[var(--text-muted)]">Target ${opportunity.fundingRequired.toLocaleString()}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-strong)]">
                        <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <p className="mt-3 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                      {opportunity.expectedDurationMonths} month term · View details
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="ui-empty">No investment campaigns have been recorded for this farm yet.</div>
          )}
        </section>

        <section>
          <SectionHeader eyebrow="Latest" title="Recent activity" />
          <div className="ui-card p-5">
            <ActivityList
              notifications={myNotifications}
              emptyMessage="No recent farm activity has been recorded."
              onSelect={(notification) => {
                markNotificationAsRead(notification.id);
                if (notification.linkTab) setActiveTab(notification.linkTab);
              }}
            />
          </div>
        </section>
      </div>

      <section>
        <SectionHeader eyebrow="Group production" title="My group projects" action={<button type="button" onClick={() => setActiveTab('group-projects')} className="text-xs font-bold text-[var(--sage)]">View all</button>} />
        {myProjects.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {myProjects.slice(0, 2).map((project) => (
              <div key={project.id} className="ui-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-strong)]">{project.projectName}</h3>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{project.location || project.cropType}</p>
                  </div>
                  <span className="ui-badge">{project.status}</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
                  <div><p className="text-[var(--text-faint)]">Target</p><p className="font-bold text-[var(--text-strong)]">${project.fundingTarget.toLocaleString()}</p></div>
                  <div><p className="text-[var(--text-faint)]">Committed</p><p className="font-bold text-[var(--text-strong)]">${project.amountCommitted.toLocaleString()}</p></div>
                  <div><p className="text-[var(--text-faint)]">Investors</p><p className="font-bold text-[var(--text-strong)]">{project.numberOfInvestors}</p></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="ui-empty">No group projects have been created for this farm.</div>
        )}
      </section>

      <section>
        <SectionHeader eyebrow="Marketplace" title="My listed products" action={<button type="button" onClick={() => setIsProductUploadOpen(true)} className="text-xs font-bold text-[var(--sage)]">Add listing</button>} />
        {myProducts.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {myProducts.map((product) => (
              <div key={product.id} className="ui-card flex items-center gap-4 p-4">
                <img src={product.images?.[0] || AGRICULTURE_IMAGES.produce} alt="" className="h-16 w-16 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-bold text-[var(--text-strong)]">{product.name}</h3>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {product.quantityAvailable} {product.unit} · ${product.pricePerUnit ?? product.price ?? 0}/{product.unit}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-faint)]">{product.location}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Remove "${product.name}" from the marketplace?`)) deleteProduct(product.id);
                  }}
                  className="ui-btn ui-btn-secondary h-9 w-9 p-0"
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="ui-empty">You have not listed any products yet.</div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <SectionHeader eyebrow="Records" title="Real tasks from your profile" />
          <div className="ui-card divide-y divide-[var(--border-subtle)] p-5">
            {recordTasks.length > 0 ? recordTasks.map((task) => (
              <button key={task.label} type="button" onClick={task.action} className="flex w-full items-center justify-between gap-3 py-3 text-left first:pt-0 last:pb-0">
                <div>
                  <p className="text-xs font-bold text-[var(--text-strong)]">{task.label}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{task.detail}</p>
                </div>
                <ArrowRight size={15} className="shrink-0 text-[var(--sage)]" />
              </button>
            )) : (
              <div className="flex items-center gap-2 py-2 text-xs font-semibold text-[var(--sage)]">
                <CheckCircle2 size={16} /> Your core farm records are complete.
              </div>
            )}
          </div>
        </section>

        <section>
          <SectionHeader eyebrow="Mundi" title="Starting points" action={<button type="button" onClick={() => setActiveTab('farm-ai')} className="text-xs font-bold text-[var(--sage)]">Open Mundi</button>} />
          <div className="ui-card-accent p-5">
            <div className="mb-4 flex items-center gap-2 text-white/85">
              <Bot size={18} />
              <p className="text-xs font-bold uppercase tracking-[0.12em]">Ask about your farm</p>
            </div>
            <div className="space-y-2">
              {SUGGESTED_FARM_AI_QUESTIONS.slice(0, 3).map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => setActiveTab('farm-ai')}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-left text-xs font-semibold text-white hover:bg-white/15"
                >
                  <span className="line-clamp-1">{question}</span>
                  <ArrowRight size={14} className="shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {farmerProfile && farmerProfileLoadState === 'loaded' && <FarmerDocumentsPanel />}
    </div>
  );
};
