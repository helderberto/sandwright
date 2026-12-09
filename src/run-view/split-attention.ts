import { needsAttention, type RunTab } from './runs.ts';
import type { RunRecord } from './types.ts';

export interface AttentionSplit {
  readonly attention: readonly RunRecord[];
  readonly batched: readonly RunRecord[];
}

// Needs-attention runs leave their batches for a section above them, except on Finished.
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
    attention: runs.filter(needsAttention),
    batched: runs.filter((run) => !needsAttention(run)),
  };
};
