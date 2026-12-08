import { isActive } from '#/run-view';
import type { RunRecord } from './types';

const NOT_MERGED = 'Not merged: ';

export interface Waiting {
  readonly kind: 'waiting';
}

export interface Published {
  readonly kind: 'open' | 'merged';
  readonly number: number | null;
  readonly url: string;
}

export interface NotMerged {
  readonly kind: 'notMerged';
  readonly number: number | null;
  readonly url: string;
  readonly reason: string;
}

export type Landing = Waiting | Published | NotMerged;

const prNumber = (url: string): number | null => {
  const match = /\/pull\/(\d+)/.exec(url);
  return match?.[1] === undefined ? null : Number(match[1]);
};

// Only an issue run, or a brief run its batch merges, lands when the batch ends.
const landsLater = (run: RunRecord): boolean => run.issue !== null || run.batch?.merge === true;

// Read from the record alone: the batch publishes a run's pull request, then merges it.
export const landingState = ({
  run,
  batchRuns,
}: {
  readonly run: RunRecord;
  readonly batchRuns: readonly RunRecord[];
}): Landing | null => {
  if (run.prUrl === null) {
    const waiting =
      run.status === 'done' && landsLater(run) && batchRuns.some((other) => isActive(other.status));
    return waiting ? { kind: 'waiting' } : null;
  }
  const pr = { number: prNumber(run.prUrl), url: run.prUrl };
  if (run.error?.startsWith(NOT_MERGED) === true) {
    return { kind: 'notMerged', ...pr, reason: run.error.slice(NOT_MERGED.length) };
  }
  return { kind: run.status === 'done' && run.batch?.merge === true ? 'merged' : 'open', ...pr };
};

const STATE_WORDS = { open: 'open', merged: 'merged', notMerged: 'not merged' } as const;

export const landingLabel = (landing: Landing): string => {
  if (landing.kind === 'waiting') {
    return 'Lands when the batch ends';
  }
  const pr = landing.number === null ? 'PR' : `#${landing.number}`;
  return `${pr} ${STATE_WORDS[landing.kind]}`;
};

export const waitingToLand = (runs: readonly RunRecord[]): number =>
  runs.filter((run) => landingState({ run, batchRuns: runs })?.kind === 'waiting').length;
