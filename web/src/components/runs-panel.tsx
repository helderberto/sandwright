import type { ComponentProps } from 'react';

import { Button } from '@/components/ui/button';
import type { RunPages } from '@/hooks/use-run-pages';
import type { RunRecord } from '@/lib/types';
import type { ViewState } from '@/lib/view-state';

import { RunList, type BatchContext } from './run-list';
import {
  EmptyState,
  ListSkeleton,
  NoMatches,
  NoProjectRuns,
  NothingFinished,
  NothingNeedsYou,
  NothingRunning,
} from './states';

interface RunsPanelProps {
  readonly runs: readonly RunRecord[] | null;
  readonly view: Pick<ViewState, 'tab' | 'query'>;
  readonly pages: Pick<RunPages, 'attention' | 'batches' | 'hidden' | 'showMore'>;
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
  readonly onReset: () => void;
  readonly missingProject: ComponentProps<typeof NoProjectRuns> | null;
  readonly batchContext: BatchContext;
}

export const RunsPanel = ({
  runs,
  view,
  pages,
  now,
  cursorId,
  onOpen,
  onReset,
  missingProject,
  batchContext,
}: RunsPanelProps) => {
  if (runs === null) {
    return <ListSkeleton />;
  }
  if (runs.length === 0) {
    return <EmptyState />;
  }
  if (missingProject !== null) {
    return <NoProjectRuns {...missingProject} />;
  }
  if (pages.batches.length === 0 && pages.attention.length === 0) {
    if (view.tab === 'attention' && view.query === '') {
      return <NothingNeedsYou />;
    }
    if (view.tab === 'running' && view.query === '') {
      return <NothingRunning />;
    }
    if (view.tab === 'finished' && view.query === '') {
      return <NothingFinished />;
    }
    return <NoMatches onReset={onReset} />;
  }
  return (
    <>
      <RunList
        attention={pages.attention}
        batches={pages.batches}
        now={now}
        cursorId={cursorId}
        onOpen={onOpen}
        batchContext={batchContext}
      />
      {pages.hidden === 0 ? null : (
        <Button variant="outline" className="self-center" onClick={pages.showMore}>
          Show more
          <span className="text-muted-foreground">{pages.hidden} older</span>
        </Button>
      )}
    </>
  );
};
