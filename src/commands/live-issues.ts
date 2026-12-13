import { LIVE_STATUSES, type RunRecord } from '#/shared';

// Issues another batch in this repo is running now, so a watch never starts them twice.
// A record whose process died reads as interrupted, so it never counts.
export const liveIssues = async ({
  records,
  repo,
  batchId,
}: {
  records: () => Promise<readonly RunRecord[]>;
  repo: string;
  batchId: string;
}) =>
  (await records()).flatMap((record) =>
    record.repo === repo &&
    record.batchId !== batchId &&
    record.issue !== null &&
    LIVE_STATUSES.includes(record.status)
      ? [record.issue.number]
      : [],
  );
