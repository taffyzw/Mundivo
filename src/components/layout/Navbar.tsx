import React, { useState } from 'react';
import {
  Sprout,
  Heart,
  Bot,
  ShoppingBag,
  User as UserIcon,
  ChevronDown,
  Shield,
  LayoutDashboard,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../types';

export const Navbar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    currentRole,
    switchUserRole,
  } = useApp();

  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const mainNavItems = [
    { id: 'home', label: 'Home', icon: Sprout },
    { id: 'discover', label: 'Discover', icon: Heart },
    { id: 'farm-ai', label: 'Farm AI', icon: Bot },
    { id: 'market', label: 'Market', icon: ShoppingBag },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Brand Logo & Name */}
        <div
          id="farnivo-logo"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#1B4332] text-white flex items-center justify-center shadow-xs">
            <Sprout size={18} className="text-[#81B29A] stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-[#1B4332] tracking-tight leading-none">
              Farnivo
            </h1>
            <p className="text-[9px] uppercase tracking-wider text-stone-400 font-bold hidden sm:block">
              Connecting Agriculture. Growing Opportunity.
            </p>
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
        </nav>

        {/* Right Controls: Role Switcher & Profile */}
        <div className="flex items-center gap-3">
          {/* Admin Quick Link (If role is admin) */}
          {currentRole === 'admin' && (
            <button
              onClick={() => setActiveTab('admin')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-colors"
            >
              <Shield size={13} className="text-emerald-400" />
              Admin Console
            </button>
          )}

          {/* Quick Role Switcher Pill */}
          <div className="relative">
            <button
              id="role-picker-btn"
              onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
              className="flex items-center gap-2 bg-[#F1F3EC] px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full border border-stone-200 hover:bg-[#E7EBDD] text-xs font-bold text-[#1B4332] transition-colors"
            >
              <div className="w-2 h-2 bg-[#81B29A] rounded-full animate-pulse" />
              <span className="capitalize hidden sm:inline">
                {currentRole === 'farmer' && 'Farmer'}
                {currentRole === 'investor' && 'Investor'}
                {currentRole === 'buyer' && 'Buyer'}
                {currentRole === 'admin' && 'Admin'}
              </span>
              <span className="capitalize sm:hidden text-[11px] font-bold">
                {currentRole}
              </span>
              <ChevronDown size={13} className="text-[#1B4332]/60" />
            </button>

            {roleDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-stone-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3.5 py-1 text-[10px] uppercase font-extrabold text-stone-400 tracking-wider">
                  Switch Mode
                </div>
                {(['farmer', 'investor', 'buyer', 'admin'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      switchUserRole(r);
                      setRoleDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs font-bold flex items-center justify-between hover:bg-[#F1F3EC] ${
                      currentRole === r ? 'text-[#1B4332] bg-[#F1F3EC]/80 font-black' : 'text-stone-700'
                    }`}
                  >
                    <span className="capitalize">{r} Mode</span>
                    {currentRole === r && <span className="text-[10px] text-[#1B4332] font-black">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* User Profile Avatar Link */}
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
        </div>
      </div>
    </header>
  );
};
