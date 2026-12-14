import { isMerged } from './is-merged.ts';
import type { RunRecord } from './types.ts';

// The fields it reads, so the dashboard page's mirror of RunRecord fits too.
interface MergeFacts {
  readonly status: RunRecord['status'];
  readonly batch: { readonly merge: boolean } | null;
  readonly revert?: object | null;
  readonly passes: readonly unknown[];
}

export interface FirstTry {
  readonly merged: number;
  readonly firstTry: number;
}

// The runs that merged, and those that needed no more than one pass to get there.
export const firstTry = (runs: readonly MergeFacts[]): FirstTry => {
  const merged = runs.filter(isMerged);
  return { merged: merged.length, firstTry: merged.filter((run) => run.passes.length <= 1).length };
};
