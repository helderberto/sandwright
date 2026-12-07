import { useEffect, useState } from 'react';

import type { PaletteId } from '@/lib/palettes';
import { applyPalette, readStoredPalette, storePalette } from '@/lib/theme-dom';

export const usePalette = () => {
  const [palette, setPalette] = useState<PaletteId>(readStoredPalette);

  useEffect(() => {
    storePalette(palette);
    applyPalette(palette);
  }, [palette]);

  return { palette, setPalette };
};
