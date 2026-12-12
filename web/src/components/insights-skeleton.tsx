import { Skeleton } from '@/components/ui/skeleton';

import { INSIGHTS_PAGE, INSIGHTS_TILE, INSIGHTS_TILES } from './insights-layout';

// The Insights page before the runs arrive: title and filter, four tiles, then the table.
export const InsightsSkeleton = () => (
  <main aria-busy="true" className={INSIGHTS_PAGE}>
    <p role="status" aria-label="Loading insights" className="sr-only">
      Loading insights
    </p>
    <Skeleton data-skeleton="back" className="h-5 w-28" />
    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-3">
      <Skeleton data-skeleton="title" className="h-7 w-28" />
      <Skeleton data-skeleton="filter" className="h-9 w-60" />
    </div>
    <Skeleton aria-hidden="true" className="-mt-3 h-5 w-64" />
    <div aria-hidden="true" data-skeleton="tiles" className={INSIGHTS_TILES}>
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className={INSIGHTS_TILE}>
          <Skeleton className="h-full" />
        </div>
      ))}
    </div>
    <Skeleton data-skeleton="table" aria-hidden="true" className="h-60 rounded-xl" />
  </main>
);
