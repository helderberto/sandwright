import { SearchXIcon } from 'lucide-react';
import { useState } from 'react';

import { filterReviews, type ReviewState } from '@/lib/reviews';
import type { RunRecord } from '@/lib/types';

import { ReviewList } from './review-list';
import { VerdictFilter } from './verdict-filter';

// The Reviews tab: the reviewed runs of the project and search, by verdict.
export const ReviewsPanel = ({
  runs,
  now,
  onOpen,
}: {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
}) => {
  const [verdict, setVerdict] = useState<ReviewState | null>(null);
  const rows = filterReviews(runs, verdict);
  return (
    <section aria-label="Reviews" className="flex flex-col gap-3">
      <div className="flex justify-end">
        <VerdictFilter value={verdict} onChange={setVerdict} />
      </div>
      {rows.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-surface/60 px-6 py-14 text-center">
          <SearchXIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-4 text-base font-semibold">No reviews match</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            A reviewer agent reads each run that passes its checks, when review is on.
          </p>
        </div>
      ) : (
        <ReviewList rows={rows} now={now} onOpen={onOpen} />
      )}
    </section>
  );
};
