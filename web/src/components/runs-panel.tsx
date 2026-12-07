import type { ComponentProps } from 'react';

import type { Batch } from '@/lib/runs';

import { RunList } from './run-list';
import { EmptyState, NoMatches, NoProjectRuns } from './states';

export const RunsPanel = ({
  total,
  batches,
  now,
  cursorId,
  onOpen,
  onReset,
  missingProject,
}: {
  readonly total: number;
  readonly batches: readonly Batch[];
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
  readonly onReset: () => void;
  readonly missingProject: ComponentProps<typeof NoProjectRuns> | null;
}) => {
  if (total === 0) {
    return <EmptyState />;
  }
  if (missingProject !== null) {
    return <NoProjectRuns {...missingProject} />;
  }
  if (batches.length === 0) {
    return <NoMatches onReset={onReset} />;
  }
  return <RunList batches={batches} now={now} cursorId={cursorId} onOpen={onOpen} />;
};
