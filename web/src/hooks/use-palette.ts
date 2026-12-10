import { useEffect, useState } from 'react';

import { parsePalette, type PaletteId } from '@/lib/palettes';
import { applyPalette, readChosenPalette, readStoredPalette, storePalette } from '@/lib/theme-dom';

// The header menu and the Settings view each hold the palette: this event keeps them in step.
export const PALETTE_EVENT = 'sandwright:palette';

export const usePalette = () => {
  const [palette, setPalette] = useState<PaletteId>(readStoredPalette);

  useEffect(() => {
    applyPalette(palette);
  }, [palette]);

  useEffect(() => {
    const sync = (event: Event) => {
      if (event instanceof CustomEvent) {
        setPalette(parsePalette(String(event.detail)));
      }
    };
    window.addEventListener(PALETTE_EVENT, sync);
    return () => {
      window.removeEventListener(PALETTE_EVENT, sync);
    };
  }, []);

  return {
    palette,
    setPalette: (next: PaletteId) => {
      storePalette(next);
      window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: next }));
    },
  };
};

// Until the device picks a palette, the machine config's theme is the one to show. It isn't stored.
export const useDefaultPalette = (theme: string | undefined): void => {
  useEffect(() => {
    if (theme !== undefined && readChosenPalette() === null) {
      window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: parsePalette(theme) }));
    }
  }, [theme]);
};
