import type { RunNote, RunRecord } from './types';

// The notes a person sent the run's task for a next pass, oldest first.
export const sentNotes = ({
  run,
  runs,
}: {
  readonly run: RunRecord;
  readonly runs: readonly RunRecord[];
}): readonly RunNote[] => {
  const ids = new Set([run.id, ...run.triage.earlier.map((attempt) => attempt.id)]);
  return runs
    .filter((each) => ids.has(each.id))
    .flatMap((each) => (each.note === null ? [] : [each.note]))
    .toSorted((a, b) => a.addedAt.localeCompare(b.addedAt));
};
