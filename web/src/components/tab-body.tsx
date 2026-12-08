import { ListChecksIcon } from 'lucide-react';
import { Suspense, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import type { ActOnRuns, ResolveRuns } from '@/lib/run-actions';
import type { RunTab } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { CauseGroups } from './cause-groups';
import { LazyReviewsPanel } from './lazy-screens';
import { ListSkeleton } from './states';

// What a tab shows: Reviews its own list, Needs attention its cause groups above the run list.
export const TabBody = ({
  tab,
  runs,
  now,
  onOpen,
  onResolve,
  onBulk,
  onTriage,
  children,
}: {
  readonly tab: RunTab;
  // The runs on this tab, after the project and the search.
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onBulk: ActOnRuns | null;
  readonly onTriage: () => void;
  // The run list.
  readonly children: ReactNode;
}) => {
  if (tab === 'reviews') {
    return (
      <Suspense fallback={<ListSkeleton label="Loading reviews" />}>
        <LazyReviewsPanel runs={runs} now={now} onOpen={onOpen} />
      </Suspense>
    );
  }
  return (
    <>
      {tab === 'attention' && runs.length > 0 ? (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" aria-keyshortcuts="t" onClick={onTriage}>
            <ListChecksIcon aria-hidden="true" />
            Triage
          </Button>
        </div>
      ) : null}
      {tab === 'attention' ? (
        <CauseGroups runs={runs} onOpen={onOpen} onResolve={onResolve} onBulk={onBulk} />
      ) : null}
      {children}
    </>
  );
};
