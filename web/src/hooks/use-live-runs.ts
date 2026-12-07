import { useState } from 'react';

import { readStored, store } from '@/lib/storage';
import type { RunRecord } from '@/lib/types';

const LIVE_KEY = 'sandwright:live';

type Runs = readonly RunRecord[] | null;

interface Frozen {
  readonly runs: Runs;
  readonly waiting: number;
}

export interface LiveRuns {
  // What the page shows: the latest runs, or the ones it held when paused.
  readonly runs: Runs;
  readonly paused: boolean;
  readonly waiting: number;
  readonly setPaused: (paused: boolean) => void;
}

// Paused holds the list still and counts each update that arrives, until Resume.
export const useLiveRuns = (runs: Runs): LiveRuns => {
  const [paused, setPaused] = useState(() => readStored(LIVE_KEY) === 'paused');
  const [frozen, setFrozen] = useState<Frozen>({ runs, waiting: 0 });
  const [seen, setSeen] = useState(runs);

  if (seen !== runs) {
    setSeen(runs);
    // A reload while paused holds the first list that arrives.
    const held = frozen.runs !== null;
    setFrozen(held ? { ...frozen, waiting: frozen.waiting + 1 } : { runs, waiting: 0 });
  }

  return {
    runs: paused ? frozen.runs : runs,
    paused,
    waiting: paused ? frozen.waiting : 0,
    setPaused: (next) => {
      store({ key: LIVE_KEY, value: next ? 'paused' : 'live' });
      setPaused(next);
      setFrozen({ runs, waiting: 0 });
    },
  };
};
