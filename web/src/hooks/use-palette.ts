import { useEffect, useState } from 'react';

import { parsePalette, type PaletteId } from '@/lib/palettes';
import { applyPalette, readStoredPalette, storePalette } from '@/lib/theme-dom';

// The header menu and the Settings view each hold the palette: this event keeps them in step.
const PALETTE_EVENT = 'sandwright:palette';

export const usePalette = () => {
  const [palette, setPalette] = useState<PaletteId>(readStoredPalette);

  useEffect(() => {
    storePalette(palette);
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
      window.dispatchEvent(new CustomEvent(PALETTE_EVENT, { detail: next }));
    },
  };
};
