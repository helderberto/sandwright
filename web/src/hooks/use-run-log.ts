import { useEffect, useState } from 'react';

import { fetchLog } from '@/lib/api';

const REFRESH_MS = 2000;

export interface RunLog {
  readonly lines: readonly string[] | null;
  readonly failed: boolean;
}

interface LogState extends RunLog {
  readonly id: string | null;
}

const EMPTY: LogState = { id: null, lines: null, failed: false };

// The tail of a run's log, refetched every 2 s while the run is still going.
export const useRunLog = (options: {
  readonly id: string | null;
  readonly live: boolean;
}): RunLog => {
  const { id, live } = options;
  const [state, setState] = useState<LogState>(EMPTY);

  useEffect(() => {
    if (id === null) {
      return undefined;
    }
    const controller = new AbortController();
    const load = () => {
      fetchLog({ id, signal: controller.signal }).then(
        (lines) => {
          setState({ id, lines, failed: false });
        },
        () => {
          if (!controller.signal.aborted) {
            setState((previous) =>
              previous.id === id
                ? { ...previous, failed: true }
                : { id, lines: null, failed: true },
            );
          }
        },
      );
    };
    load();
    if (!live) {
      return () => {
        controller.abort();
      };
    }
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [id, live]);

  // A log fetched for another run is stale the moment the sheet switches runs.
  return state.id === id ? state : EMPTY;
};
