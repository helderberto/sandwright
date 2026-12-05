import type { Batch } from '@/lib/runs';

import { RunList } from './run-list';
import { EmptyState, NoMatches } from './states';

export const RunsPanel = ({
  total,
  batches,
  now,
  cursorId,
  onOpen,
  onReset,
}: {
  readonly total: number;
  readonly batches: readonly Batch[];
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
  readonly onReset: () => void;
}) => {
  if (total === 0) {
    return <EmptyState />;
  }
  if (batches.length === 0) {
    return <NoMatches onReset={onReset} />;
  }
  return <RunList batches={batches} now={now} cursorId={cursorId} onOpen={onOpen} />;
};
