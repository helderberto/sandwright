import { Skeleton } from '@/components/ui/skeleton';
import { pageClass } from '@/lib/page-class';
import { RAIL_SEEN_KEY } from '@/lib/rail-seen';

const ROWS = [0, 1, 2, 3, 4, 5];

const readRailSeen = (): boolean => {
  try {
    return window.localStorage.getItem(RAIL_SEEN_KEY) === 'true';
  } catch {
    return false;
  }
};

const SummaryPlaceholder = () => (
  <div
    data-skeleton="summary"
    className="overflow-hidden rounded-xl border bg-surface"
    aria-hidden="true"
  >
    <div className="flex h-12 items-center justify-between border-b px-4 sm:px-5">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-8 w-28" />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-6">
      {ROWS.map((key) => (
        <div key={key} className="flex flex-col gap-1 p-4 sm:p-5">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-8 w-12" />
          <Skeleton className="h-4 w-28" />
        </div>
      ))}
    </div>
  </div>
);

const ToolbarPlaceholder = () => (
  <div
    data-skeleton="toolbar"
    className="flex flex-col gap-3 sm:flex-row sm:items-center"
    aria-hidden="true"
  >
    <Skeleton className="h-9 w-full sm:w-96" />
    <Skeleton className="h-9 w-full sm:ml-auto sm:max-w-md sm:flex-1" />
  </div>
);

const ListPlaceholder = () => (
  <div
    data-skeleton="list"
    className="rounded-xl border bg-surface p-2 pt-4 sm:p-4"
    aria-hidden="true"
  >
    <Skeleton className="mb-3 h-5 w-56" />
    {ROWS.map((key) => (
      <div key={key} className="flex items-center gap-4 py-3 pl-12">
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        <Skeleton className="hidden h-4 w-16 md:block" />
        <Skeleton className="hidden h-4 w-16 md:block" />
      </div>
    ))}
  </div>
);

// The runs page before its runs arrive: same frame and blocks, so the data swaps in without a jump.
export const RunsSkeleton = () => (
  <main aria-busy="true" className={pageClass()}>
    <p role="status" aria-label="Loading runs" className="sr-only">
      Loading runs
    </p>
    <div className="flex flex-col gap-6 md:flex-row md:items-start">
      {readRailSeen() ? (
        <Skeleton data-skeleton="rail" className="hidden h-96 w-72 shrink-0 md:block" />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-6">
        <SummaryPlaceholder />
        <div className="flex flex-col gap-4">
          <ToolbarPlaceholder />
          <ListPlaceholder />
        </div>
      </div>
    </div>
  </main>
);
