import { needsAttention } from '#/run-view';
import type { RunRecord } from './types';

export const STALE_MS = 24 * 60 * 60 * 1000;

const SAFE_PATH = /^[\w./~+-]+$/;

const shellQuote = (path: string): string =>
  SAFE_PATH.test(path) ? path : `'${path.replaceAll("'", `'\\''`)}'`;

export const runCommand = ({
  repo,
  watch,
}: {
  readonly repo: string;
  readonly watch: boolean;
}): string => `cd ${shellQuote(repo)} && sandwright run --issues${watch ? ' --watch' : ''}`;

// Runs still needing you a day after they ended: past the point of a quick look.
export const staleRuns = ({
  runs,
  now,
}: {
  readonly runs: readonly RunRecord[];
  readonly now: number;
}): readonly RunRecord[] =>
  runs.filter(
    (run) => needsAttention(run) && now - Date.parse(run.finishedAt ?? run.queuedAt) > STALE_MS,
  );

export interface LiveBatch {
  readonly id: string;
  readonly live: number;
}

// The batch queued last among those a run of can still stop.
export const liveBatch = (runs: readonly RunRecord[]): LiveBatch | null => {
  const stoppable = runs.filter((run) => run.allowedActions.includes('stopBatch'));
  const newest = stoppable.toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt))[0];
  return newest === undefined
    ? null
    : {
        id: newest.batchId,
        live: stoppable.filter((run) => run.batchId === newest.batchId).length,
      };
};
