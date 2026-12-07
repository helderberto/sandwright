import { useState } from 'react';

import { DEFAULT_WINDOW, isSummaryWindow, type SummaryWindow } from '@/lib/summary-window';
import type { ViewState } from '@/lib/view-state';

export const WINDOW_KEY = 'sandwright:summary-window';

export interface SummaryWindowChoice {
  readonly value: SummaryWindow;
  readonly change: (value: SummaryWindow) => void;
}

const read = (): SummaryWindow => {
  try {
    const stored = window.localStorage.getItem(WINDOW_KEY) ?? '';
    return isSummaryWindow(stored) ? stored : DEFAULT_WINDOW;
  } catch {
    return DEFAULT_WINDOW;
  }
};

const write = (value: SummaryWindow): void => {
  try {
    window.localStorage.setItem(WINDOW_KEY, value);
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};

// The URL's window wins; without one, the window last picked in this browser.
export const useSummaryWindow = (
  view: ViewState,
  changeView: (patch: Partial<ViewState>) => void,
): SummaryWindowChoice => {
  const [stored, setStored] = useState(read);
  return {
    value: view.window ?? stored,
    change: (value) => {
      write(value);
      setStored(value);
      changeView({ window: value });
    },
  };
};
