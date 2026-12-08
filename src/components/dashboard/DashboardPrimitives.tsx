import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight } from 'lucide-react';
import type { Notification } from '../../types';

interface DashboardHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}

export const DashboardHero: React.FC<DashboardHeroProps> = ({
  eyebrow,
  title,
  description,
  image,
  actions,
  badge,
}) => (
  <section className="ui-card relative min-h-[240px] overflow-hidden sm:min-h-[280px]">
    <img
      src={image}
      alt=""
      className="absolute inset-0 h-full w-full object-cover object-center brightness-[0.92] dark:brightness-[0.62] dark:saturate-[0.9]"
    />
    <div
      className="absolute inset-0"
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(9, 24, 14, 0.94) 0%, rgba(9, 24, 14, 0.78) 46%, rgba(9, 24, 14, 0.24) 100%)',
      }}
    />
    <div className="relative flex min-h-[240px] flex-col justify-between gap-8 p-6 text-white sm:min-h-[280px] sm:p-8">
      <div className="max-w-2xl space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/75">{eyebrow}</span>
          {badge}
        </div>
        <h1 className="font-display text-2xl font-semibold leading-tight text-white sm:text-4xl">{title}</h1>
        <p className="max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  </section>
);

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  detail: React.ReactNode;
  icon: LucideIcon;
  tone?: 'default' | 'accent' | 'warning';
}

export const KpiCard: React.FC<KpiCardProps> = ({ label, value, detail, icon: Icon, tone = 'default' }) => {
  const iconClass =
    tone === 'accent'
      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
      : tone === 'warning'
        ? 'bg-[color-mix(in_srgb,var(--clay)_14%,transparent)] text-[var(--clay)]'
        : 'bg-[color-mix(in_srgb,var(--sage)_18%,transparent)] text-[var(--sage)]';

  return (
    <div className="ui-kpi space-y-3">
      <div className="flex items-start justify-between gap-2">
        <span className="ui-eyebrow">{label}</span>
        <span className={`ui-icon-tile h-8 w-8 ${iconClass}`}>
          <Icon size={15} />
        </span>
      </div>
      <div className="font-display text-xl font-semibold leading-none text-[var(--text-strong)] sm:text-2xl">
        {value}
      </div>
      <p className="text-[11px] leading-snug text-[var(--text-muted)]">{detail}</p>
    </div>
  );
};

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  action?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ eyebrow, title, action }) => (
  <div className="mb-4 flex items-end justify-between gap-3">
    <div>
      {eyebrow && <p className="ui-eyebrow mb-1">{eyebrow}</p>}
      <h2 className="ui-section-title">{title}</h2>
    </div>
    {action}
  </div>
);

interface CropCardProps {
  name: string;
  image: string;
  meta: string;
}

export const CropCard: React.FC<CropCardProps> = ({ name, image, meta }) => (
  <div className="ui-card overflow-hidden">
    <div className="relative h-28 overflow-hidden sm:h-32">
      <img src={image} alt="" className="h-full w-full object-cover" />
    </div>
    <div className="p-4">
      <p className="truncate text-sm font-bold text-[var(--text-strong)]">{name}</p>
      <p className="mt-1 text-[11px] text-[var(--text-muted)]">{meta}</p>
    </div>
  </div>
);

interface ActivityListProps {
  notifications: Notification[];
  onSelect: (notification: Notification) => void;
  emptyMessage?: string;
}

export const ActivityList: React.FC<ActivityListProps> = ({ notifications, onSelect, emptyMessage }) => {
  if (notifications.length === 0) {
    return <div className="ui-empty">{emptyMessage ?? 'No recent activity has been recorded.'}</div>;
  }

  return (
    <div className="divide-y divide-[var(--border-subtle)]">
      {notifications.slice(0, 5).map((notification) => (
        <button
          key={notification.id}
          type="button"
          onClick={() => onSelect(notification)}
          className="flex w-full items-center justify-between gap-4 py-3 text-left"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[var(--text-strong)]">{notification.title}</p>
            <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">{notification.message}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-[10px] text-[var(--text-faint)]">{notification.timestamp}</span>
            <ArrowRight size={14} className="text-[var(--sage)]" />
          </div>
        </button>
      ))}
    </div>
  );
};
