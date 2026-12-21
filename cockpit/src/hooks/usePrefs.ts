import { useCallback, useEffect, useMemo, useState } from 'react';
import { PREF_KEYS, initialRailCollapsed, initialTheme, initialZone, safeStorage, writePref, type Theme } from '../lib/prefs.ts';
import { browserZone, isValidZone } from '../lib/time.ts';

export function prefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function usePrefs(): {
  theme: Theme;
  setTheme: (t: Theme) => void;
  zone: string;
  setZone: (z: string) => void;
  railCollapsed: boolean;
  toggleRail: () => void;
} {
  const store = useMemo(() => safeStorage(), []);
  const [theme, setThemeState] = useState<Theme>(() => initialTheme(store, prefersDark()));
  const [zone, setZoneState] = useState<string>(() => initialZone(store, browserZone(), isValidZone));
  const [railCollapsed, setRailCollapsedState] = useState<boolean>(() => initialRailCollapsed(store));
  useEffect(() => {
    document.documentElement.dataset['theme'] = theme;
  }, [theme]);
  const setTheme = useCallback(
    (t: Theme) => {
      setThemeState(t);
      writePref(store, PREF_KEYS.theme, t);
    },
    [store],
  );
  const setZone = useCallback(
    (z: string) => {
      if (!isValidZone(z)) return;
      setZoneState(z);
      writePref(store, PREF_KEYS.zone, z);
    },
    [store],
  );
  const toggleRail = useCallback(() => {
    setRailCollapsedState((prev) => {
      const next = !prev;
      writePref(store, PREF_KEYS.railCollapsed, String(next));
      return next;
    });
  }, [store]);
  return { theme, setTheme, zone, setZone, railCollapsed, toggleRail };
}
