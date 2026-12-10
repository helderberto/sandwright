import { isActive, needsAttention } from '#/run-view';
import type { RunRecord } from './types';

export const PAGE_SIZES = [50, 100, 200, 500] as const;

export type PageSize = (typeof PAGE_SIZES)[number];

export const PAGE_SIZE_KEY = 'sandwright:page-size';

export type PageSizeStorage = Pick<Storage, 'getItem' | 'setItem'>;

// A getter, since reading `localStorage` itself throws where storage is blocked.
type StorageGetter = () => PageSizeStorage;

export interface RunPage {
  readonly shown: readonly RunRecord[];
  readonly hidden: number;
}

const alwaysShown = (run: RunRecord): boolean => isActive(run.status) || needsAttention(run);

// The limit applies to finished runs only: active and needs-attention runs always show.
export const pageRuns = ({
  runs,
  limit,
}: {
  readonly runs: readonly RunRecord[];
  readonly limit: number;
}): RunPage => {
  const finished = runs.filter((run) => !alwaysShown(run));
  const kept = new Set(
    finished
      .toSorted((a, b) => Date.parse(b.queuedAt) - Date.parse(a.queuedAt))
      .slice(0, limit)
      .map((run) => run.id),
  );
  return {
    shown: runs.filter((run) => alwaysShown(run) || kept.has(run.id)),
    hidden: finished.length - kept.size,
  };
};

export const parsePageSize = (value: string | null): PageSize =>
  PAGE_SIZES.find((size) => String(size) === value) ?? PAGE_SIZES[0];

export const readPageSize = (storage: StorageGetter): PageSize => {
  try {
    return parsePageSize(storage().getItem(PAGE_SIZE_KEY));
  } catch {
    return PAGE_SIZES[0];
  }
};

export const writePageSize = (storage: StorageGetter, size: PageSize): void => {
  try {
    storage().setItem(PAGE_SIZE_KEY, String(size));
  } catch {
    // Storage can be off (private mode); the choice then lasts for this page only.
  }
};
