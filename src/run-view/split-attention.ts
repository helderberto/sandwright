import { needsAttention, type RunTab } from './runs.ts';
import type { RunRecord } from './types.ts';

export interface AttentionSplit {
  readonly attention: readonly RunRecord[];
  readonly batched: readonly RunRecord[];
}

const holdsUp = (run: RunRecord) => Math.min(run.stops?.length ?? 0, 1);

// Needs-attention runs leave their batches for a section above them, except on Finished.
// A stuck blocker sorts first.
export const splitAttention = ({
  runs,
  tab,
}: {
  readonly runs: readonly RunRecord[];
  readonly tab: RunTab;
}): AttentionSplit => {
  if (tab === 'finished') {
    return { attention: [], batched: runs };
  }
  return {
    attention: runs.filter(needsAttention).toSorted((a, b) => holdsUp(b) - holdsUp(a)),
    batched: runs.filter((run) => !needsAttention(run)),
  };
};
