import React, { useEffect, useRef, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference } from '../../lib/theme';

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'system', label: 'System', icon: Monitor },
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export const ThemeMenu: React.FC = () => {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const ActiveIcon = preference === 'system'
    ? Monitor
    : resolvedTheme === 'dark'
      ? Moon
      : Sun;

  return (
    <div className="relative shrink-0" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={`Appearance: ${preference}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={`Appearance: ${preference}`}
        className="ui-btn ui-btn-secondary h-9 w-9 p-0"
      >
        <ActiveIcon size={17} />
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Appearance"
          className="ui-card absolute right-0 top-11 z-50 w-56 overflow-hidden p-1.5"
        >
          <p className="ui-eyebrow px-2.5 pb-1.5 pt-1">
            Appearance
          </p>
          {OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = preference === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setPreference(option.value);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                  selected
                    ? 'bg-[var(--surface-muted)] text-[var(--text-strong)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-strong)]'
                }`}
              >
                <Icon size={15} />
                <span className="flex-1">{option.label}</span>
                {selected && <Check size={14} className="text-[var(--sage)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
