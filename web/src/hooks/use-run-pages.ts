import { useState } from 'react';

import { pageRuns, readPageSize, writePageSize, type PageSize } from '@/lib/page-runs';
import { groupByBatch, type Batch } from '#/run-view';
import type { RunRecord } from '@/lib/types';

const storage = () => window.localStorage;

export interface PageSizeSetting {
  readonly size: PageSize;
  readonly setSize: (size: PageSize) => void;
}

export interface RunPages {
  readonly batches: readonly Batch[];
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

// The finished runs shown, a page at a time, by batch.
export const useRunPages = (runs: readonly RunRecord[], size: PageSize): RunPages => {
  const [more, setMore] = useState(0);
  const { shown, hidden } = pageRuns({ runs, limit: size + more });
  return {
    batches: groupByBatch(shown),
    hidden,
    showMore: () => {
      setMore((current) => current + size);
    },
  };
};
