import { RUN_STATUS, redact, type RunRecord } from '#/shared';

// A queued run that failed before it started.
export const failedRecord = ({
  record,
  error,
  now,
}: {
  record: RunRecord;
  error: string;
  now: string;
}): RunRecord => ({
  ...record,
  status: RUN_STATUS.failed,
  finishedAt: now,
  error: redact(error),
  waitingFor: null,
});
