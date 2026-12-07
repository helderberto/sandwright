import { useEffect, useState } from 'react';

import { fetchWork } from '@/lib/api';
import type { RunWork } from '@/lib/types';

const REFRESH_MS = 5000;

interface WorkState {
  readonly id: string | null;
  readonly work: RunWork | null;
}

// A run's commits and changes, refetched every 5 s while the run is still going.
export const useRunWork = (options: {
  readonly id: string | null;
  readonly live: boolean;
}): RunWork | null => {
  const { id, live } = options;
  const [state, setState] = useState<WorkState>({ id: null, work: null });

  useEffect(() => {
    if (id === null) {
      return undefined;
    }
    const controller = new AbortController();
    const load = () => {
      fetchWork({ id, signal: controller.signal }).then(
        (work) => {
          setState({ id, work });
        },
        () => undefined,
      );
    };
    load();
    const timer = live ? window.setInterval(load, REFRESH_MS) : undefined;
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [id, live]);

  return state.id === id ? state.work : null;
};
