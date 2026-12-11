import { ListChecksIcon } from 'lucide-react';
import { Suspense, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import type { ActOnRun, ActOnRuns, ResolveRuns } from '@/lib/run-actions';
import type { RunTab } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { CauseGroups } from './cause-groups';
import { FollowUpsPanel } from './follow-ups-panel';
import { LazyReviewsPanel } from './lazy-screens';
import { ListSkeleton } from './states';

interface TabBodyProps {
  readonly tab: RunTab;
  // The runs on this tab, after the project and the search.
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onBulk: ActOnRuns | null;
  readonly onTriage: () => void;
  // Reports a follow-up's check failed. Null where the page can't write.
  readonly onAct: ActOnRun | null;
  // The run list.
  readonly children: ReactNode;
}

// What a tab shows: Reviews its own list, Needs attention its cause groups above the run list.
export const TabBody = ({
  tab,
  runs,
  now,
  onOpen,
  onResolve,
  onBulk,
  onTriage,
  onAct,
  children,
}: TabBodyProps) => {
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
      {tab === 'attention' ? <FollowUpsPanel onAct={onAct} /> : null}
      {tab === 'attention' ? (
        <CauseGroups runs={runs} onOpen={onOpen} onResolve={onResolve} onBulk={onBulk} />
      ) : null}
      {children}
    </>
  );
};
