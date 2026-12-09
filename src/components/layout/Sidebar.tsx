import React from 'react';
import {
  Sprout,
  Heart,
  Bot,
  ShoppingBag,
  TrendingUp,
  LogOut,
  LogIn,
  Menu,
  X,
  Download,
  Laptop,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThemeMenu } from '../settings/ThemeMenu';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose, onOpen }) => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    currentRole,
    isAuthenticated,
    setIsAuthModalOpen,
    logout,
  } = useApp();

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    onClose();
  };

  const mainNavItems = [
    { id: 'home', label: 'Home', icon: Sprout },
    { id: 'discover', label: 'Discover', icon: Heart },
    { id: 'group-projects', label: 'Group Projects', icon: TrendingUp },
    { id: 'farm-ai', label: 'Farm AI', icon: Bot },
    { id: 'market', label: 'Market', icon: ShoppingBag },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        id="app-sidebar"
        className={`
          app-sidebar w-[264px] shrink-0 flex flex-col
          fixed left-0 top-0 bottom-0 z-20 transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
        `}
      >
        {/* Logo */}
        <div
          id="mundivo-logo"
          onClick={() => handleNavClick('home')}
          className="flex items-center gap-2.5 cursor-pointer select-none px-4 py-4 sm:px-6 mb-1 border-b border-white/10"
        >
          <img
            src="/mundivo-logo-full.png"
            alt="MUNDIVO — Connecting Agriculture. Growing Opportunity."
            className="hidden sm:block h-12 lg:h-14 w-auto object-contain"
          />
          <div className="flex sm:hidden items-center gap-2">
            <img
              src="/mundivo-symbol.png"
              alt=""
              className="h-10 w-10 object-contain"
            />
            <h1 className="text-base font-black text-[#FFFDF5] tracking-tight leading-none">
              MUNDIVO
            </h1>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-2 py-2 overflow-y-auto">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              (item.id === 'home' && (activeTab === 'landing' || activeTab === 'home'));

            return (
              <button
                key={item.id}
                id={`nav-link-${item.id}`}
                onClick={() => handleNavClick(item.id)}
                className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''} w-full`}
              >
                <Icon size={18} className="shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
          {isAuthenticated && currentUser.role === 'admin' && (
            <button
              id="nav-link-admin"
              onClick={() => handleNavClick('admin')}
              className={`sidebar-link ${activeTab === 'admin' ? 'sidebar-link-active' : ''} w-full`}
            >
              <Sprout size={18} className="shrink-0 text-[#FFFDF5]" />
              <span className="whitespace-nowrap">Admin Dashboard</span>
            </button>
          )}
        </nav>

        {/* Downloads */}
        <div className="px-2 py-2 border-t border-white/10">
          <p className="text-[10px] font-bold text-[#A7B9A5] uppercase tracking-wider mb-2 px-2">
            Downloads
          </p>
          <a
            href="/downloads/mundivo.apk"
            download
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-[#FFFDF5] hover:bg-white/10 transition-colors"
          >
            <Download size={16} className="shrink-0" />
            <span className="whitespace-nowrap">Android APK</span>
          </a>
          <a
            href="/downloads/MUNDIVO-linux-x86_64.AppImage"
            download
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex w-full items-center gap-2 px-3 py-2 rounded-xl text-sm font-bold text-[#FFFDF5] hover:bg-white/10 transition-colors"
          >
            <Laptop size={16} className="shrink-0" />
            <span className="whitespace-nowrap">Linux AppImage</span>
          </a>
        </div>

        {/* Theme toggle */}
        <div className="px-2 py-2 border-t border-white/10">
          <ThemeMenu />
        </div>

        {/* User section */}
        <div className="p-4 sm:px-6 border-t border-white/10 flex-1 flex flex-col">
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-3 mb-4">
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-10 h-10 rounded-full object-cover border border-white/20"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#FFFDF5] truncate">
                    {currentUser.name.split(' ')[0]}
                  </p>
                  <p className="text-xs text-[#A7B9A5] truncate capitalize">
                    {currentRole}
                  </p>
                </div>
              </div>
              <button
                id="profile-nav-btn"
                onClick={() => handleNavClick('profile')}
                className="w-full text-left py-2.5 px-3 rounded-xl text-sm font-bold text-[#FFFDF5] hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <span>Profile</span>
              </button>
              <button
                onClick={() => {
                  void logout();
                  onClose();
                }}
                className="mt-2 w-full text-left py-2.5 px-3 rounded-xl text-sm font-bold text-[#B65C45] hover:bg-[#B65C45]/10 transition-colors flex items-center gap-2"
              >
                <LogOut size={16} className="shrink-0 text-[#B65C45]" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setIsAuthModalOpen(true);
                onClose();
              }}
              className="ui-btn ui-btn-primary w-full py-3 px-4 text-sm font-black flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <LogIn size={16} className="shrink-0" />
              <span>Sign In</span>
            </button>
          )}
        </div>

        {/* Mobile close button */}
        <button
          onClick={onClose}
          className="md:hidden p-2 absolute right-4 top-4 z-30 text-[#FFFDF5] hover:text-[#EDE6D6] transition-colors"
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </aside>

      {/* Mobile hamburger button */}
      <button
        id="mobile-menu-btn"
        onClick={onOpen}
        className="md:hidden fixed left-4 top-4 z-30 p-2 bg-[#1B3C2B] text-[#FFFDF5] rounded-lg shadow-lg hover:bg-[#142E21] transition-colors"
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>
    </>
  );
};
