import React from 'react';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference } from '../../lib/theme';

const OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  description: string;
  icon: typeof Sun;
}> = [
  {
    value: 'system',
    label: 'System',
    description: 'Follow this device automatically.',
    icon: Monitor,
  },
  {
    value: 'light',
    label: 'Light',
    description: 'Warm, natural daylight surfaces.',
    icon: Sun,
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-light, field-ready contrast.',
    icon: Moon,
  },
];

export const AppearanceSettings: React.FC = () => {
  const { preference, resolvedTheme, setPreference } = useTheme();

  return (
    <section
      id="appearance-settings"
      className="ui-card overflow-hidden"
      aria-labelledby="appearance-heading"
    >
      <div className="flex flex-col gap-2 border-b border-[var(--border-subtle)] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3">
          <span className="ui-icon-tile h-10 w-10 shrink-0">
            <Palette size={18} />
          </span>
          <div>
            <h2 id="appearance-heading" className="ui-section-title">
              Appearance
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Mundivo follows your device by default. Choose a preference for this device.
            </p>
          </div>
        </div>
        <span className="ui-badge self-start sm:self-auto">
          Currently {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3 sm:p-6">
        {OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = preference === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setPreference(option.value)}
              aria-pressed={selected}
              className={`group relative flex min-h-[112px] flex-col items-start rounded-2xl border p-4 text-left transition-all ${
                selected
                  ? 'border-[var(--primary)] bg-[var(--surface-muted)] ring-1 ring-[var(--primary)]/20'
                  : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--sage)] hover:bg-[var(--surface-hover)]'
              }`}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl ${
                  selected
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'bg-[var(--surface-strong)] text-[var(--text-muted)] group-hover:text-[var(--text-strong)]'
                }`}
              >
                <Icon size={17} />
              </span>
              <span className="mt-3 flex w-full items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--text-strong)]">{option.label}</span>
                {selected && (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--primary)] text-[var(--on-primary)]">
                    <Check size={12} />
                  </span>
                )}
              </span>
              <span className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">{option.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
