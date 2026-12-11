import { RUN_STATUS, type RunRecord } from '#/shared';

const LIVE: readonly string[] = [RUN_STATUS.queued, RUN_STATUS.running, RUN_STATUS.paused];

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
    LIVE.includes(record.status)
      ? [record.issue.number]
      : [],
  );
