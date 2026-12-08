import { nextStep } from './next-step.ts';
import type { RunRecord } from './types.ts';

export interface CauseGroup {
  readonly error: string;
  readonly runs: readonly RunRecord[];
}

const PATH = /\S*[\\/]\S*/g;
const RUN_ID = /\bsandwright-\S+/g;
const COMMIT_ID = /\b[0-9a-f]{7,40}\b/g;
const NUMBER = /\d+/g;

// The error with what differs run to run taken out: paths, ids and numbers.
export const causeKey = (error: string): string =>
  error
    .replace(PATH, '<path>')
    .replace(RUN_ID, '<id>')
    .replace(COMMIT_ID, '<id>')
    .replace(NUMBER, '<n>')
    .replace(/\s+/g, ' ')
    .trim();

// Runs that failed the same way, as one group each. A cause only one run has isn't a group.
export const sameCauseGroups = (runs: readonly RunRecord[]): readonly CauseGroup[] =>
  [...Map.groupBy(runs, (run) => (run.error === null ? null : causeKey(run.error)))]
    .filter(([key, members]) => key !== null && members.length > 1)
    .map(([, members]) => ({ error: members[0]?.error ?? '', runs: members }))
    .toSorted((a, b) => b.runs.length - a.runs.length);

export const groupCommands = (group: CauseGroup): string =>
  group.runs.flatMap((run) => nextStep(run)?.commands.slice(0, 1) ?? []).join('\n');
