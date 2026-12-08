import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'mundivo-theme-preference';

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#F7F4EB',
  dark: '#0E110F',
};

const listeners = new Set<() => void>();
let initialized = false;
let systemQuery: MediaQueryList | null = null;

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function getThemePreference(): ThemePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === 'system' ? getSystemTheme() : preference;
}

export function getResolvedTheme(): ResolvedTheme {
  return resolveTheme(getThemePreference());
}

function notifyThemeListeners(): void {
  listeners.forEach((listener) => listener());
}

function updateThemeColor(theme: ResolvedTheme): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = THEME_COLORS[theme];
}

function applyResolvedTheme(theme: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = theme === 'dark';

  root.classList.toggle('dark', isDark);
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  updateThemeColor(theme);

  // Capacitor's bundled SystemBars plugin keeps Android system icons aligned
  // with the resolved theme, including a manual Light/Dark override.
  if (Capacitor.isNativePlatform()) {
    void SystemBars.setStyle({
      style: isDark ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
    }).catch(() => {
      // Older WebViews may not expose the plugin; content theme still applies.
    });
  }
}

function handleSystemThemeChange(): void {
  if (getThemePreference() !== 'system') return;
  applyResolvedTheme(getSystemTheme());
  notifyThemeListeners();
}

export function initializeTheme(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  if (!initialized) {
    initialized = true;
    systemQuery = window.matchMedia('(prefers-color-scheme: dark)');

    if (typeof systemQuery.addEventListener === 'function') {
      systemQuery.addEventListener('change', handleSystemThemeChange);
    } else {
      // Older Android WebViews only expose the legacy listener API.
      systemQuery.addListener(handleSystemThemeChange);
    }

    // Android can resume a WebView without emitting a matchMedia change.
    // Re-checking on resume/focus keeps the app aligned with system settings.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') handleSystemThemeChange();
    });
    window.addEventListener('focus', handleSystemThemeChange);
    window.addEventListener('pageshow', handleSystemThemeChange);
  }

  applyResolvedTheme(resolveTheme(getThemePreference()));
}

export function setThemePreference(preference: ThemePreference): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // A blocked storage API must not prevent the current session from
      // switching appearance. The preference simply will not survive reloads.
    }
  }

  applyResolvedTheme(resolveTheme(preference));
  notifyThemeListeners();
}

export function subscribeToTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
