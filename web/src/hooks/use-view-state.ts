import { useEffect, useState } from 'react';

import { parseView, toQuery, type ViewState } from '@/lib/view-state';

import { useSummaryWindow } from './use-summary-window';

export type HistoryMode = 'push' | 'replace';

const readView = (): ViewState => parseView(window.location.search);

// The view lives in the URL query, so a reload, a link, Back and Forward all keep it.
export const useViewState = () => {
  const [view, setView] = useState<ViewState>(readView);

  useEffect(() => {
    const sync = () => {
      setView(readView());
    };
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('popstate', sync);
    };
  }, []);

  const changeView = (patch: Partial<ViewState>, mode: HistoryMode = 'push') => {
    const next = { ...view, ...patch };
    const query = toQuery(next);
    if (query !== window.location.search) {
      const url = `${window.location.pathname}${query}${window.location.hash}`;
      if (mode === 'push') {
        window.history.pushState(null, '', url);
      } else {
        window.history.replaceState(window.history.state, '', url);
      }
    }
    setView(next);
  };

  return [view, changeView, useSummaryWindow(view, changeView)] as const;
};
