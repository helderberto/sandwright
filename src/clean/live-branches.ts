import { resolve } from 'node:path';
import { LIVE_STATUSES, type RunRecord } from '#/shared';

// Records come from readRunRecords, which already reads a run whose process died as interrupted.
export const liveBranches = ({
  records,
  repo,
}: {
  records: readonly RunRecord[];
  repo: string;
}): readonly string[] =>
  records
    .filter(
      (record) => LIVE_STATUSES.includes(record.status) && resolve(record.repo) === resolve(repo),
    )
    .map(({ branch }) => branch);
