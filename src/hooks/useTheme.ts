import { useEffect, useState } from 'react';
import {
  parsePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from '@/lib/theme';

const query = () => window.matchMedia('(prefers-color-scheme: dark)');

function readPreference(): ThemePreference {
  try {
    return parsePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'system'; // Storage can be blocked (private windows); the app still works.
  }
}

/** Keeps <html data-theme> in sync with the chosen preference and, for "system", the OS. */
export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readPreference);

  useEffect(() => {
    const mq = query();
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(preference, mq.matches);
    };
    apply();
    try {
      if (preference === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
      // Not saved; the choice still applies for this visit.
    }
    if (preference !== 'system') return;
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [preference]);

  return [preference, setPreference] as const;
}
