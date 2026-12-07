import { resolve } from 'node:path';
import { RUN_STATUS, type RunRecord } from '#/shared';

const ACTIVE: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.running, RUN_STATUS.paused];

// Records come from readRunRecords, which already reads a run whose process died as interrupted.
export const liveBranches = ({
  records,
  repo,
}: {
  records: readonly RunRecord[];
  repo: string;
}): readonly string[] =>
  records
    .filter((record) => ACTIVE.includes(record.status) && resolve(record.repo) === resolve(repo))
    .map(({ branch }) => branch);
