import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getResolvedTheme,
  getThemePreference,
  initializeTheme,
  setThemePreference,
  subscribeToTheme,
  type ResolvedTheme,
  type ThemePreference,
} from '../lib/theme';

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(getThemePreference);
  const [resolvedTheme, setResolvedThemeState] = useState<ResolvedTheme>(getResolvedTheme);

  useEffect(() => {
    initializeTheme();

    const syncFromTheme = () => {
      setPreferenceState(getThemePreference());
      setResolvedThemeState(getResolvedTheme());
    };

    syncFromTheme();
    return subscribeToTheme(syncFromTheme);
  }, []);

  const setPreference = (nextPreference: ThemePreference) => {
    setThemePreference(nextPreference);
    setPreferenceState(nextPreference);
    setResolvedThemeState(getResolvedTheme());
  };

  const value = useMemo(
    () => ({ preference, resolvedTheme, setPreference }),
    [preference, resolvedTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return context;
};
