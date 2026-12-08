import React, { useMemo, useState } from 'react';
import {
  Bell,
  CircleHelp,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isWebApp } from '../../lib/platform';
import { ThemeMenu } from '../settings/ThemeMenu';

interface TopBarProps {
  title: string;
  subtitle?: string;
  onOpenMenu?: () => void;
  admin?: boolean;
}

const SEARCH_TARGETS: Array<{ id: string; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'discover', label: 'Discover opportunities' },
  { id: 'group-projects', label: 'Group projects' },
  { id: 'farm-ai', label: 'Mundi advisory' },
  { id: 'market', label: 'Farm market' },
  { id: 'matches', label: 'Matches' },
  { id: 'messages', label: 'Messages' },
  { id: 'profile', label: 'Profile and verification' },
  { id: 'farmer-dashboard', label: 'Farmer workspace' },
  { id: 'investor-dashboard', label: 'Investor workspace' },
  { id: 'buyer-dashboard', label: 'Buyer workspace' },
  { id: 'admin', label: 'Admin console' },
  ...(isWebApp ? [{ id: 'download-apps', label: 'Download apps' }] : []),
];

export const TopBar: React.FC<TopBarProps> = ({ title, subtitle, onOpenMenu, admin = false }) => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    currentRole,
    isAuthenticated,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    setIsAuthModalOpen,
    logout,
  } = useApp();
  const [query, setQuery] = useState('');
  const [openPanel, setOpenPanel] = useState<'notifications' | 'help' | 'account' | null>(null);

  const results = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return [];
    return SEARCH_TARGETS.filter((target) => target.label.toLowerCase().includes(value)).slice(0, 6);
  }, [query]);

  const togglePanel = (panel: 'notifications' | 'help' | 'account') => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  const goTo = (tab: string) => {
    setActiveTab(tab);
    setQuery('');
    setOpenPanel(null);
  };

  const roleLabel = currentRole
    ? currentRole.charAt(0).toUpperCase() + currentRole.slice(1)
    : 'Guest';

  return (
    <header className="app-topbar sticky top-0 z-30">
      <div className="mx-auto flex h-16 w-full max-w-[1500px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {onOpenMenu && (
          <button
            type="button"
            aria-label="Open navigation"
            onClick={onOpenMenu}
            className="ui-btn ui-btn-secondary ui-mobile-only h-10 w-10 shrink-0 p-0"
          >
            <Menu size={18} />
          </button>
        )}

        <div className="min-w-0 flex-1">
          <p className="ui-eyebrow truncate">{admin ? 'Mundivo administration' : `Mundivo ${activeTab.replace(/-/g, ' ')}`}</p>
          <h2 className="truncate font-display text-lg font-semibold leading-tight text-[var(--text-strong)] sm:text-xl">
            {title}
          </h2>
          {subtitle && <p className="mt-0.5 hidden truncate text-xs text-[var(--text-muted)] lg:block">{subtitle}</p>}
        </div>

        <div className="relative hidden shrink-0 sm:block">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search Mundivo"
            aria-label="Search Mundivo"
            className="ui-input w-40 pl-9 lg:w-64"
          />
          {results.length > 0 && (
            <div className="ui-card absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 overflow-hidden p-1.5">
              {results.map((result) => (
                <button
                  key={result.id}
                  type="button"
                  onClick={() => goTo(result.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
                >
                  <Search size={13} className="text-[var(--sage)]" />
                  {result.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <ThemeMenu />

        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="Notifications"
            onClick={() => togglePanel('notifications')}
            className="ui-btn ui-btn-secondary h-10 w-10 p-0"
          >
            <Bell size={17} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--clay)] px-1 text-[10px] font-bold text-white">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          {openPanel === 'notifications' && (
            <div className="ui-card absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden">
              <div className="border-b border-[var(--border)] px-4 py-3">
                <p className="text-sm font-bold text-[var(--text-strong)]">Notifications</p>
                <p className="text-[11px] text-[var(--text-muted)]">{unreadNotificationsCount} unread</p>
              </div>
              <div className="no-scrollbar max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="p-4 text-xs text-[var(--text-muted)]">No notifications yet.</p>
                ) : (
                  notifications.slice(0, 8).map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => {
                        markNotificationAsRead(notification.id);
                        if (notification.linkTab) goTo(notification.linkTab);
                        else setOpenPanel(null);
                      }}
                      className={`block w-full border-b border-[var(--border-subtle)] px-4 py-3 text-left last:border-0 hover:bg-[var(--surface-hover)] ${
                        notification.read ? '' : 'bg-[var(--surface-muted)]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[var(--text-strong)]">{notification.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--text-muted)]">{notification.message}</p>
                      <p className="mt-1 text-[10px] text-[var(--text-faint)]">{notification.timestamp}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative hidden shrink-0 lg:block">
          <button
            type="button"
            aria-label="Help"
            onClick={() => togglePanel('help')}
            className="ui-btn ui-btn-secondary h-10 w-10 p-0"
          >
            <CircleHelp size={17} />
          </button>
          {openPanel === 'help' && (
            <div className="ui-card absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 p-1.5">
              <button type="button" onClick={() => goTo('farm-ai')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]">
                <Sparkles size={14} className="text-[var(--accent)]" /> Ask Mundi
              </button>
              <button type="button" onClick={() => goTo('profile')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]">
                <UserRound size={14} className="text-[var(--sage)]" /> Profile and verification
              </button>
              <button type="button" onClick={() => goTo('profile')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]">
                <Settings size={14} className="text-[var(--sage)]" /> Appearance settings
              </button>
            </div>
          )}
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-label="Account menu"
            onClick={() => togglePanel('account')}
            className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-2 hover:bg-[var(--surface-hover)]"
          >
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="h-8 w-8 rounded-full object-cover"
            />
            <span className="hidden text-xs font-bold text-[var(--text)] lg:inline">
              {currentUser.name.split(' ')[0]}
            </span>
          </button>
          {openPanel === 'account' && (
            <div className="ui-card absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 overflow-hidden">
              <div className="border-b border-[var(--border)] px-4 py-3">
                <p className="truncate text-xs font-bold text-[var(--text-strong)]">{currentUser.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{roleLabel} workspace</p>
              </div>
              <div className="p-1.5">
                <button type="button" onClick={() => goTo('profile')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]">
                  <UserRound size={14} /> Profile and settings
                </button>
                {currentRole === 'admin' && (
                  <button type="button" onClick={() => goTo('admin')} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]">
                    <Shield size={14} /> Admin console
                  </button>
                )}
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => { setOpenPanel(null); void logout(); }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--danger)] hover:bg-[var(--surface-hover)]"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setOpenPanel(null); setIsAuthModalOpen(true); }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
                  >
                    <LogIn size={14} /> Sign in
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
