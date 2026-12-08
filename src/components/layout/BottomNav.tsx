import React, { useState } from 'react';
import {
  Bot,
  BriefcaseBusiness,
  Download,
  Heart,
  LayoutDashboard,
  Leaf,
  Menu,
  MessageSquare,
  Settings,
  Shield,
  ShoppingBag,
  Sprout,
  UserRound,
  Wheat,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isWebApp } from '../../lib/platform';

/**
 * Compact vertical floating navigation pill, fixed on the left side of the
 * dashboard below the header. Five destinations: Home, Discover, Projects,
 * Market, More. Every other Mundivo destination remains reachable through
 * the "More" sheet using the same setActiveTab navigation handlers.
 */
export const BottomNav: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentRole,
    isAuthenticated,
    isOnboardingComplete,
  } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const primaryItems = [
    { id: 'home', label: 'Home', icon: Sprout },
    { id: 'discover', label: 'Discover', icon: Leaf },
    { id: 'group-projects', label: 'Projects', icon: Wheat },
    { id: 'market', label: 'Market', icon: ShoppingBag },
  ];

  const moreItems = [
    ...primaryItems,
    { id: 'farm-ai', label: 'Mundi', icon: Bot },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'matches', label: 'Matches', icon: Heart },
    { id: 'profile', label: 'Profile & settings', icon: UserRound },
    ...(isWebApp ? [{ id: 'download-apps', label: 'Download apps', icon: Download }] : []),
    ...(isAuthenticated && currentRole === 'farmer' ? [{ id: 'farmer-dashboard', label: 'Farmer workspace', icon: LayoutDashboard }] : []),
    ...(isAuthenticated && currentRole === 'investor' ? [{ id: 'investor-dashboard', label: 'Investor workspace', icon: BriefcaseBusiness }] : []),
    ...(isAuthenticated && currentRole === 'buyer' ? [{ id: 'buyer-dashboard', label: 'Buyer workspace', icon: ShoppingBag }] : []),
    ...(isAuthenticated && currentRole === 'admin' ? [{ id: 'admin', label: 'Admin console', icon: Shield }] : []),
    ...(isAuthenticated && currentRole === 'farmer' && !isOnboardingComplete()
      ? [{ id: 'onboarding-farmer', label: 'Complete farm profile', icon: Sprout }]
      : []),
    ...(isAuthenticated && currentRole === 'investor' && !isOnboardingComplete()
      ? [{ id: 'onboarding-investor', label: 'Complete investor profile', icon: BriefcaseBusiness }]
      : []),
  ];

  const goTo = (id: string) => {
    setActiveTab(id);
    setMoreOpen(false);
  };

  const isActive = (id: string) =>
    activeTab === id || (id === 'home' && (activeTab === 'home' || activeTab === 'landing'));

  const anyPrimaryActive = primaryItems.some((item) => isActive(item.id));
  const moreActive = moreOpen || !anyPrimaryActive;

  const itemBase =
    'flex min-w-[3.25rem] flex-1 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-[10px] font-bold leading-tight tracking-[0.01em] transition-colors duration-150 ease-out motion-reduce:transition-none';
  const itemActive = 'bg-[var(--brand-forest)] text-white shadow-sm';
  const itemInactive =
    'text-[var(--text-muted)] hover:bg-[color-mix(in_srgb,var(--brand-forest)_10%,transparent)] hover:text-[var(--brand-forest)]';
  const iconBase = 'shrink-0';

  return (
    <>
      {moreOpen && (
        <button
          type="button"
          aria-label="Close more menu"
          onClick={() => setMoreOpen(false)}
          className="fixed inset-0 z-40 bg-black/50"
        />
      )}

      <nav
        id="mobile-bottom-nav"
        aria-label="Primary"
        className="fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex justify-center px-3"
      >
        <div className="flex max-w-[calc(100vw-1.5rem)] items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--brand-forest)_28%,transparent)] bg-[var(--surface-glass-strong)] p-1.5 shadow-[0_8px_24px_rgba(27,60,43,0.13),0_1px_0_rgba(255,255,255,0.55)_inset] backdrop-blur-md">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                id={`bottom-nav-${item.id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => goTo(item.id)}
                className={`${itemBase} ${active ? itemActive : itemInactive}`}
              >
                <Icon
                  size={20}
                  strokeWidth={active ? 2.3 : 1.8}
                  className={`${iconBase} ${active ? 'text-white' : 'text-[var(--brand-forest)]'}`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            id="bottom-nav-more"
            aria-label="More"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((open) => !open)}
            className={`${itemBase} ${moreActive ? itemActive : itemInactive}`}
          >
            {moreOpen ? (
              <X size={20} className={`${iconBase} ${moreActive ? 'text-white' : 'text-[var(--brand-forest)]'}`} />
            ) : (
              <Menu size={20} className={`${iconBase} ${moreActive ? 'text-white' : 'text-[var(--brand-forest)]'}`} />
            )}
            <span>More</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="ui-card fixed inset-x-3 bottom-[calc(6.5rem+env(safe-area-inset-bottom))] z-50 max-h-[70dvh] overflow-y-auto p-3 md:inset-x-auto md:left-1/2 md:w-80 md:-translate-x-1/2">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="ui-eyebrow">All Mundivo features</p>
            <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="text-[var(--text-muted)]">
              <X size={18} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goTo(item.id)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors duration-150 motion-reduce:transition-none ${
                    active
                      ? 'border-[var(--brand-forest)] bg-[var(--surface-muted)] text-[var(--text-strong)]'
                      : 'border-[var(--border)] text-[var(--text)]'
                  }`}
                >
                  <Icon size={15} className="shrink-0 text-[var(--sage)]" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => goTo('profile')}
            className="mt-3 flex w-full items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2.5 text-left text-xs font-semibold text-[var(--text)]"
          >
            <Settings size={15} className="text-[var(--sage)]" />
            Appearance settings
          </button>
        </div>
      )}
    </>
  );
};
