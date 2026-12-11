import { useState } from 'react';

import { Button } from '@/components/ui/button';

import { filterReviews, type ReviewState } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { EmptyPanel } from './empty-panel';
import { ReviewList } from './review-list';
import { VerdictFilter } from './verdict-filter';

interface ReviewsPanelProps {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
}

// The Reviews tab: the reviewed runs of the project and search, by verdict.
export const ReviewsPanel = ({ runs, now, onOpen }: ReviewsPanelProps) => {
  const [verdict, setVerdict] = useState<ReviewState | null>(null);
  const rows = filterReviews(runs, verdict);
  return (
    <section aria-label="Reviews" className="flex flex-col gap-3">
      <div className="flex justify-end">
        <VerdictFilter value={verdict} onChange={setVerdict} />
      </div>
      {rows.length === 0 ? (
        <EmptyPanel
          heading={verdict === null ? 'No reviews yet' : 'No reviews match'}
          action={
            verdict === null ? undefined : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setVerdict(null);
                }}
              >
                Show every verdict
              </Button>
            )
          }
        >
          A reviewer agent reads each run that passes its checks, when review is on.
        </EmptyPanel>
      ) : (
        <ReviewList rows={rows} now={now} onOpen={onOpen} />
      )}
    </section>
  );
};
