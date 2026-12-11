import { useEffect, useState } from 'react';

import {
  DISPLAY_STORAGE_KEY,
  parseDisplay,
  serializeDisplay,
  type DisplaySettings,
} from '@/lib/display';
import { readStored, store } from '@/lib/storage';

export interface Display {
  readonly display: DisplaySettings;
  readonly changeDisplay: (patch: Partial<DisplaySettings>) => void;
}

// Density, page width, times and collapsed batches, kept in the browser. Density and width style every page.
export const useDisplaySettings = (): Display => {
  const [display, setDisplay] = useState(() => parseDisplay(readStored(DISPLAY_STORAGE_KEY)));

  useEffect(() => {
    document.documentElement.dataset.density = display.density;
  }, [display.density]);

  useEffect(() => {
    document.documentElement.dataset.width = display.width;
  }, [display.width]);

  return {
    display,
    changeDisplay: (patch) => {
      const next = { ...display, ...patch };
      store({ key: DISPLAY_STORAGE_KEY, value: serializeDisplay(next) });
      setDisplay(next);
    },
  };
};
