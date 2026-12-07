import { useState } from 'react';

import { pageRuns, readPageSize, writePageSize, type PageSize } from '@/lib/page-runs';
import { groupByBatch, type Batch } from '@/lib/runs';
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
  readonly setting: PageSizeSetting;
}

// The finished runs shown, a page at a time, by batch. The page size is kept in the browser.
export const useRunPages = (runs: readonly RunRecord[]): RunPages => {
  const [size, setSize] = useState(() => readPageSize(storage));
  const [more, setMore] = useState(0);
  const { shown, hidden } = pageRuns({ runs, limit: size + more });
  return {
    batches: groupByBatch(shown),
    hidden,
    showMore: () => {
      setMore((current) => current + size);
    },
    setting: {
      size,
      setSize: (next) => {
        writePageSize(storage, next);
        setSize(next);
      },
    },
  };
};
