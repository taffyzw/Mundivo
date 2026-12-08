import React from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Heart,
  LayoutDashboard,
  ShoppingBag,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface HomeFeature {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
}

const FEATURES: HomeFeature[] = [
  {
    id: 'discover',
    title: 'Discover',
    description: 'Swipe through farms and investors matched to your goals.',
    icon: Heart,
  },
  {
    id: 'farm-ai',
    title: 'Mundi',
    description: 'Practical agronomy guidance for Zimbabwean conditions.',
    icon: Bot,
  },
  {
    id: 'market',
    title: 'Farm Market',
    description: 'Buy and sell produce directly, from farm gate to buyer.',
    icon: ShoppingBag,
  },
  {
    id: 'group-projects',
    title: 'Group Projects',
    description: 'Pool capital into transparent, verified production projects.',
    icon: TrendingUp,
  },
];

const compactUsd = (value: number): string => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `$${millions % 1 === 0 ? millions.toFixed(0) : millions.toFixed(1)}M`;
  }
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`;
  return `$${value.toLocaleString()}`;
};

export const LandingPage: React.FC = () => {
  const {
    setActiveTab,
    currentRole,
    currentUser,
    isAuthenticated,
    setIsAuthModalOpen,
    opportunities,
    products,
    groupProjects,
  } = useApp();

  const firstName = currentUser.name.trim().split(/\s+/)[0];

  const openWorkspace = () => {
    if (currentRole === 'investor') setActiveTab('investor-dashboard');
    else if (currentRole === 'buyer') setActiveTab('buyer-dashboard');
    else if (currentRole === 'admin') setActiveTab('admin');
    else setActiveTab('farmer-dashboard');
  };

  const supportCopy = !isAuthenticated
    ? 'Connecting Zimbabwean farmers, investors and buyers with clear records and direct access.'
    : currentRole === 'farmer'
      ? 'Your farm, investor matches and market listings in one place.'
      : currentRole === 'investor'
        ? 'Discover verified farms and keep every commitment in view.'
        : currentRole === 'buyer'
          ? 'Source directly from Zimbabwean producers with verified records.'
          : 'Platform operations, verification and market activity at a glance.';

  const activeOpportunities = opportunities.filter(
    (opportunity) => opportunity.status === 'active',
  );
  const capitalSought = activeOpportunities.reduce(
    (total, opportunity) => total + opportunity.fundingRequired,
    0,
  );
  const listedProduce = products.filter(
    (product) => product.status !== 'sold_out',
  ).length;
  const openGroupProjects = groupProjects.filter(
    (project) => project.status === 'OPEN',
  ).length;

  const statistics = [
    { label: 'Live opportunities', value: activeOpportunities.length.toString() },
    { label: 'Capital sought', value: compactUsd(capitalSought) },
    { label: 'Produce listings', value: listedProduce.toString() },
    { label: 'Open group projects', value: openGroupProjects.toString() },
  ];

  return (
    <div id="landing-page" className="mx-auto w-full max-w-5xl py-4 sm:py-8">
      {/* Welcome */}
      <header className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="ui-badge border-[var(--border-strong)] bg-[var(--surface)]">
            <Sprout size={12} className="text-[var(--sage)]" />
            Zimbabwe · AgriTech
          </span>
          {isAuthenticated && (
            <span className="text-[11px] font-bold capitalize text-[var(--text-muted)]">
              Signed in as {currentRole}
            </span>
          )}
        </div>

        <div className="max-w-2xl space-y-3">
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-[var(--heading)] sm:text-4xl">
            {isAuthenticated ? `Welcome back, ${firstName}` : 'Welcome to Mundivo'}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
            {supportCopy}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          {isAuthenticated ? (
            <button
              id="home-primary-action"
              type="button"
              onClick={openWorkspace}
              className="ui-btn ui-btn-primary px-5 py-3 text-sm"
            >
              <LayoutDashboard size={17} />
              Open my workspace
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              id="home-primary-action"
              type="button"
              onClick={() => setActiveTab('discover')}
              className="ui-btn ui-btn-primary px-5 py-3 text-sm"
            >
              Explore opportunities
              <ArrowRight size={16} />
            </button>
          )}

          {!isAuthenticated && (
            <button
              id="home-signin-action"
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] transition-colors hover:text-[var(--heading)]"
            >
              Sign in or create an account
              <ArrowUpRight size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Live platform statistics */}
      <section aria-label="Mundivo platform statistics" className="ui-card mt-10 overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-[var(--border-subtle)] sm:grid-cols-4">
          {statistics.map((statistic) => (
            <div key={statistic.label} className="bg-[var(--surface-glass-strong)] px-4 py-5 sm:px-5">
              <p className="font-display text-2xl font-semibold leading-none text-[var(--heading)]">
                {statistic.value}
              </p>
              <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">
                {statistic.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Main features */}
      <section className="mt-10 space-y-4" aria-label="Main features">
        <div className="flex items-end justify-between gap-3">
          <h2 className="ui-section-title">Where would you like to go?</h2>
          <span className="hidden text-[11px] font-medium text-[var(--text-muted)] sm:inline">
            Four tools. One agricultural workspace.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <button
                key={feature.id}
                id={`home-feature-${feature.id}`}
                type="button"
                onClick={() => setActiveTab(feature.id)}
                className="ui-card group flex flex-col items-start gap-3 p-4 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] sm:p-5"
              >
                <span className="ui-icon-tile">
                  <Icon size={19} />
                </span>
                <span className="space-y-1">
                  <span className="block text-sm font-bold text-[var(--heading)]">
                    {feature.title}
                  </span>
                  <span className="block text-[11px] leading-relaxed text-[var(--text-muted)]">
                    {feature.description}
                  </span>
                </span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[11px] font-bold text-[var(--primary)]">
                  Open
                  <ArrowRight
                    size={13}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
