import React from 'react';
import {
  Sprout,
  Heart,
  Bot,
  ShoppingBag,
  TrendingUp,
  User as UserIcon,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isAndroid, isTauriDesktop } from '../../lib/platform';

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    currentRole,
    isAuthenticated,
    setIsAuthModalOpen,
    logout,
    isOnboardingComplete,
    farmerProfileLoadState,
  } = useApp();

  // Floating navigation is limited to installed Android and Tauri desktop apps.
  // Browser web layout intentionally retains its original sticky full-width header.
  const useFloatingNavbar = isAndroid || isTauriDesktop;

  const mainNavItems = [
    { id: 'home', label: 'Home', icon: Sprout },
    { id: 'discover', label: 'Discover', icon: Heart },
    { id: 'group-projects', label: 'Group Projects', icon: TrendingUp },
    { id: 'farm-ai', label: 'Farm AI', icon: Bot },
    { id: 'market', label: 'Market', icon: ShoppingBag },
  ];

  return (
    <>
      <header
        className={useFloatingNavbar
          ? "fixed left-1/2 top-[calc(env(safe-area-inset-top)+0.75rem)] z-40 w-[calc(100%-1.5rem)] max-w-[1440px] -translate-x-1/2 rounded-2xl border border-stone-200 bg-white/95 shadow-lg backdrop-blur-md"
          : "sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-2xs"}
      >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <div
          id="mundivo-logo"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none"
        >
          <img
            src="/mundivo-logo-full.png"
            alt="MUNDIVO — Connecting Agriculture. Growing Opportunity."
            className="hidden sm:block h-14 lg:h-16 w-auto object-contain"
          />
          <div className="flex sm:hidden items-center gap-2">
            <img
              src="/mundivo-symbol.png"
              alt=""
              className="h-10 w-10 object-contain"
            />
            <h1 className="text-base font-black text-[#1B4332] tracking-tight leading-none">
              MUNDIVO
            </h1>
          </div>
        </div>

        {/* Desktop Primary Nav Links (Simple & Focused) */}
        <nav className="hidden md:flex items-center gap-1.5">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.id === 'home' && (activeTab === 'landing' || activeTab === 'home'));

            return (
              <button
                key={item.id}
                id={`nav-link-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                  isActive
                    ? 'bg-[#F1F3EC] text-[#1B4332] shadow-2xs'
                    : 'text-stone-600 hover:text-[#1B4332] hover:bg-[#F8F9F4]'
                }`}
              >
                <Icon
                  size={16}
                  className={
                    isActive
                      ? item.id === 'discover'
                        ? 'text-rose-600 fill-rose-600'
                        : 'text-[#1B4332]'
                      : 'text-stone-400'
                  }
                />
                <span>{item.label}</span>
              </button>
            );
          })}
          {isAuthenticated && currentUser.role === 'admin' && (
            <button
              id="nav-link-admin"
              onClick={() => setActiveTab('admin')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeTab === 'admin' ? 'bg-[#F1F3EC] text-[#1B4332]' : 'text-stone-600 hover:text-[#1B4332] hover:bg-[#F8F9F4]'
              }`}
            >
              Admin Dashboard
            </button>
          )}
        </nav>

        {/* Right Controls: authenticated role and account */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? <>
          {currentRole === 'farmer' && !isOnboardingComplete() && farmerProfileLoadState === 'not_found' && <button onClick={() => setActiveTab('onboarding-farmer')} className="hidden sm:inline-flex items-center rounded-xl bg-[#E9EDC9] px-3 py-2 text-xs font-black text-[#1B4332]">Complete Farm Profile</button>}
          {currentRole === 'investor' && !isOnboardingComplete() && <button onClick={() => setActiveTab('onboarding-investor')} className="hidden sm:inline-flex items-center rounded-xl bg-[#E9EDC9] px-3 py-2 text-xs font-black text-[#1B4332]">Complete Investor Profile</button>}
          <span className="hidden sm:inline-flex items-center gap-2 bg-[#F1F3EC] px-3.5 py-2 rounded-full border border-stone-200 text-xs font-bold text-[#1B4332]"><span className="w-2 h-2 bg-[#81B29A] rounded-full" />{currentRole === 'farmer' ? 'Farmer workspace' : currentRole === 'admin' ? 'Admin workspace' : currentRole === 'buyer' ? 'Buyer workspace' : 'Investor workspace'}</span>
          <button
            id="profile-nav-btn"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border transition-all ${
              activeTab === 'profile'
                ? 'border-[#1B4332] bg-[#F1F3EC]'
                : 'border-stone-200 hover:border-stone-300 bg-white'
            }`}
            title="User Profile & Settings"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="w-7 h-7 rounded-full object-cover border border-stone-200"
            />
            <span className="text-xs font-bold text-stone-800 hidden sm:inline truncate max-w-[100px]">
              {currentUser.name.split(' ')[0]}
            </span>
          </button>
          <button onClick={() => void logout()} className="p-2 text-stone-500 hover:text-rose-700" title="Sign out"><LogOut size={18} /></button>
          </> : <button onClick={() => setIsAuthModalOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-black text-white hover:bg-[#143526]"><LogIn size={16} />Sign in</button>}
        </div>
      </div>
      </header>
      {useFloatingNavbar && <div aria-hidden="true" className="h-20 shrink-0" />}
    </>
  );
};
