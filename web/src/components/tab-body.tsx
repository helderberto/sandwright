import type { ReactNode } from 'react';

import type { ActOnRuns, ResolveRuns } from '@/lib/run-actions';
import type { RunTab } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';

import { CauseGroups } from './cause-groups';
import { ReviewsPanel } from './reviews-panel';

// What a tab shows: Reviews its own list, Needs attention its cause groups above the run list.
export const TabBody = ({
  tab,
  runs,
  now,
  onOpen,
  onResolve,
  onBulk,
  children,
}: {
  readonly tab: RunTab;
  // The runs on this tab, after the project and the search.
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly onOpen: (id: string) => void;
  readonly onResolve: ResolveRuns | null;
  readonly onBulk: ActOnRuns | null;
  // The run list.
  readonly children: ReactNode;
}) => {
  if (tab === 'reviews') {
    return <ReviewsPanel runs={runs} now={now} onOpen={onOpen} />;
  }
  return (
    <>
      {tab === 'attention' ? (
        <CauseGroups runs={runs} onOpen={onOpen} onResolve={onResolve} onBulk={onBulk} />
      ) : null}
      {children}
    </>
  );
};
