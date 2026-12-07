import { useEffect, useRef } from 'react';

import { coalesce, diffRuns } from '@/lib/notify';
import type { RunRecord } from '@/lib/types';

// Speaks a run finishing or needing attention once, when it changes.
export const useRunAnnouncements = (options: {
  readonly runs: readonly RunRecord[] | null;
  readonly announce: (message: string) => void;
}): void => {
  const { runs, announce } = options;
  const previousRef = useRef<readonly RunRecord[] | null>(null);

  useEffect(() => {
    if (runs === null) {
      return;
    }
    const events = diffRuns({ previous: previousRef.current, next: runs });
    previousRef.current = runs;
    if (events.length > 0) {
      announce(
        coalesce({ events, runs })
          .map((notification) => notification.title)
          .join('. '),
      );
    }
  }, [runs, announce]);
};
