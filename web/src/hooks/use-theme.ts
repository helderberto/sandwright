import { useEffect, useState } from 'react';

import { resolveTheme } from '@/lib/theme';
import type { ThemePreference } from '@/lib/theme';
import {
  applyTheme,
  DARK_QUERY,
  readStoredPreference,
  storePreference,
  systemPrefersDark,
} from '@/lib/theme-dom';

export const useTheme = () => {
  const [preference, setPreference] = useState<ThemePreference>(readStoredPreference);

  useEffect(() => {
    storePreference(preference);
    applyTheme(resolveTheme({ preference, systemDark: systemPrefersDark() }));
    if (preference !== 'system') {
      return undefined;
    }
    const media = window.matchMedia(DARK_QUERY);
    const follow = (event: MediaQueryListEvent) => {
      applyTheme(resolveTheme({ preference, systemDark: event.matches }));
    };
    media.addEventListener('change', follow);
    return () => {
      media.removeEventListener('change', follow);
    };
  }, [preference]);

  return { preference, setPreference };
};
