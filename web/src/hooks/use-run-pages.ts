import { useState } from 'react';

import { pageRuns, readPageSize, writePageSize, type PageSize } from '@/lib/page-runs';
import { groupByBatch, splitAttention, type Batch, type RunTab } from '#/run-view';
import type { RunRecord } from '@/lib/types';

const storage = () => window.localStorage;

export interface PageSizeSetting {
  readonly size: PageSize;
  readonly setSize: (size: PageSize) => void;
}

export interface RunPages {
  readonly attention: readonly RunRecord[];
  readonly batches: readonly Batch[];
  // Every shown run's id, in screen order.
  readonly ids: readonly string[];
  readonly hidden: number;
  readonly showMore: () => void;
}

// The page size is kept in the browser. The header menu and the runs page share it.
export const usePageSize = (): PageSizeSetting => {
  const [size, setSize] = useState(() => readPageSize(storage));
  return {
    size,
    setSize: (next) => {
      writePageSize(storage, next);
      setSize(next);
    },
  };
};

// Needs-attention runs on top, then the finished runs shown a page at a time, by batch.
export const useRunPages = ({
  runs,
  tab,
  size,
}: {
  readonly runs: readonly RunRecord[];
  readonly tab: RunTab;
  readonly size: PageSize;
}): RunPages => {
  const [more, setMore] = useState(0);
  const { attention, batched } = splitAttention({ runs, tab });
  const { shown, hidden } = pageRuns({ runs: batched, limit: size + more });
  const batches = groupByBatch(shown);
  return {
    attention,
    batches,
    ids: [...attention, ...batches.flatMap((batch) => batch.runs)].map((run) => run.id),
    hidden,
    showMore: () => {
      setMore((current) => current + size);
    },
  };
};
