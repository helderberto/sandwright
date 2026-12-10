import { useEffect, useState } from 'react';

import { usePalette } from '@/hooks/use-palette';
import { pinnedMode } from '@/lib/palettes';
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
  const { palette } = usePalette();
  const pinned = pinnedMode(palette);

  useEffect(() => {
    storePreference(preference);
    applyTheme(resolveTheme({ preference, systemDark: systemPrefersDark(), pinned }));
    if (preference !== 'system') {
      return undefined;
    }
    const media = window.matchMedia(DARK_QUERY);
    const follow = (event: MediaQueryListEvent) => {
      applyTheme(resolveTheme({ preference, systemDark: event.matches, pinned }));
    };
    media.addEventListener('change', follow);
    return () => {
      media.removeEventListener('change', follow);
    };
  }, [preference, pinned]);

  return { preference, setPreference };
};
