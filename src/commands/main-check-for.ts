import { publishedRecord, type SaveRecord } from '#/run-state';
import type { Job, MainCheck, RunRecord } from '#/shared';

// Checks main after a run's pull request merged, and reverts that merge if it turned main red.
export type MainGreen = (input: {
  runId: string;
  job: Job;
  wasGreen: boolean;
}) => Promise<MainCheck>;

// The record is saved with its pull request first: a revert finds the merge through it.
export const mainCheckFor =
  ({
    records,
    save,
    mainGreen,
  }: {
    records: readonly { job: Job; record: RunRecord }[];
    save: SaveRecord;
    mainGreen: MainGreen;
  }) =>
  async ({ job, pr, wasGreen }: { job: Job; pr: string; wasGreen: boolean }) => {
    const found = records.find(({ job: other }) => other.branch === job.branch);
    if (found === undefined) {
      return { passed: true };
    }
    await save(publishedRecord({ record: found.record, pr, merge: 'merged' }));
    return mainGreen({ runId: found.record.id, job, wasGreen });
  };
