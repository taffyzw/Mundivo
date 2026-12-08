import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Sprout } from 'lucide-react';

export interface SidebarItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number | null;
  alert?: boolean;
  group?: string;
}

interface AppSidebarProps {
  items: SidebarItem[];
  activeId: string;
  onSelect: (id: string) => void;
  subtitle?: string;
  footer?: React.ReactNode;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  items,
  activeId,
  onSelect,
  subtitle = 'Connecting Agriculture. Growing Opportunity.',
  footer,
  mobileOpen,
  onCloseMobile,
}) => {
  const groups = Array.from(new Set(items.map((item) => item.group ?? 'Workspace')));

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        className={`app-sidebar fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col transition-transform duration-200 md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/10 backdrop-blur-sm">
            <img src="/mundivo-symbol.png" alt="" className="h-8 w-8 object-contain" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-semibold leading-none tracking-tight text-white">MUNDIVO</p>
            <p className="mt-1 truncate text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--sidebar-muted)]">
              {subtitle}
            </p>
          </div>
        </div>

        <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {groups.map((group) => (
            <div key={group} className="space-y-1">
              <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--sidebar-muted)]">
                {group}
              </p>
              {items.filter((item) => (item.group ?? 'Workspace') === group).map((item) => {
                const Icon = item.icon;
                const isActive = activeId === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    id={`sidebar-nav-${item.id}`}
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                    className={`sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.badge !== null && item.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.alert
                            ? 'bg-[var(--danger)] text-white'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 px-4 py-4">
          {footer ?? (
            <div className="flex items-center gap-2 text-[11px] text-[var(--sidebar-muted)]">
              <Sprout size={15} />
              <span>Grown in Zimbabwe</span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
