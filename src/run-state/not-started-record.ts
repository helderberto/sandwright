import { NotStartedError, RUN_STATUS, type RunRecord } from '#/shared';

export const notStartedRecord = ({
  record,
  now,
}: {
  record: RunRecord;
  now: string;
}): RunRecord => ({
  ...record,
  status: RUN_STATUS.notStarted,
  finishedAt: now,
  error: new NotStartedError().message,
  waitingFor: null,
});
