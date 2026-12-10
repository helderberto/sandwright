import { useEffect, useState } from 'react';

import { PALETTE_EVENT } from '@/hooks/use-palette';
import { DEFAULT_PALETTE, parsePalette, pinnedMode } from '@/lib/palettes';
import { resolveTheme } from '@/lib/theme';
import type { ThemePreference } from '@/lib/theme';
import {
  applyTheme,
  DARK_QUERY,
  readStoredPreference,
  storePreference,
  systemPrefersDark,
} from '@/lib/theme-dom';

const shownPalette = (): string => document.documentElement.dataset.palette ?? DEFAULT_PALETTE;

export const useTheme = () => {
  const [preference, setPreference] = useState<ThemePreference>(readStoredPreference);

  useEffect(() => {
    storePreference(preference);
    const apply = ({
      systemDark,
      palette,
    }: {
      readonly systemDark: boolean;
      readonly palette: string;
    }) => {
      applyTheme(resolveTheme({ preference, systemDark, pinned: pinnedMode(palette) }));
    };
    apply({ systemDark: systemPrefersDark(), palette: shownPalette() });
    // A palette with one mode pins the page to it, and the next palette may not.
    const follow = (event: Event) => {
      if (event instanceof CustomEvent) {
        apply({ systemDark: systemPrefersDark(), palette: parsePalette(String(event.detail)) });
      }
    };
    window.addEventListener(PALETTE_EVENT, follow);
    const media = preference === 'system' ? window.matchMedia(DARK_QUERY) : null;
    const followSystem = (event: MediaQueryListEvent) => {
      apply({ systemDark: event.matches, palette: shownPalette() });
    };
    media?.addEventListener('change', followSystem);
    return () => {
      window.removeEventListener(PALETTE_EVENT, follow);
      media?.removeEventListener('change', followSystem);
    };
  }, [preference]);

  return { preference, setPreference };
};
