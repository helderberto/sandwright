import type { RunRecord } from './types';

const newestFirst = (a: RunRecord, b: RunRecord) =>
  b.queuedAt.localeCompare(a.queuedAt) || b.id.localeCompare(a.id);

// Every run of the run's task, the run itself included, newest first.
export const taskAttempts = ({
  run,
  runs,
}: {
  readonly run: RunRecord;
  readonly runs: readonly RunRecord[];
}): readonly RunRecord[] => {
  const earlier = new Set(run.triage.earlier.map(({ id }) => id));
  const sameTask = runs.filter(
    (each) =>
      each.id !== run.id &&
      (earlier.has(each.id) || each.triage.earlier.some(({ id }) => id === run.id)),
  );
  return [run, ...sameTask].toSorted(newestFirst);
};
