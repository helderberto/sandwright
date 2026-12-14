import { RUN_STATUS, type MainCheck, type RunRecord } from '#/shared';
import { recordedMainCheck } from './main-check-record.ts';
import { errorText } from './run-record.ts';

// A pull request left open, though merging was asked for, needs a person: the run needs attention.
export const publishedRecord = ({
  record,
  pr,
  merge,
  mainCheck,
}: {
  record: RunRecord;
  pr: string | Error | undefined;
  merge?: string | Error | undefined;
  mainCheck?: MainCheck | undefined;
}): RunRecord => {
  if (pr === undefined) {
    return record;
  }
  if (pr instanceof Error) {
    return { ...record, error: `Not published: ${errorText(pr)}` };
  }
  return merge instanceof Error
    ? {
        ...record,
        prUrl: pr,
        status: RUN_STATUS.incomplete,
        error: `Not merged: ${errorText(merge)}`,
      }
    : {
        ...record,
        prUrl: pr,
        ...(mainCheck === undefined ? {} : { mainCheck: recordedMainCheck(mainCheck) }),
      };
};
