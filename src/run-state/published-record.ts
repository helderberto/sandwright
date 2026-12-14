import { RUN_STATUS, type EvidenceLink, type MainCheck, type RunRecord } from '#/shared';
import { recordedMainCheck } from './main-check-record.ts';
import { errorText } from './run-record.ts';

// A pull request left open, though merging was asked for, needs a person: the run needs attention.
export const publishedRecord = ({
  record,
  pr,
  merge,
  mainCheck,
  evidence,
}: {
  record: RunRecord;
  pr: string | Error | undefined;
  merge?: string | Error | undefined;
  mainCheck?: MainCheck | undefined;
  evidence?: readonly EvidenceLink[] | undefined;
}): RunRecord => {
  if (pr === undefined) {
    return record;
  }
  if (pr instanceof Error) {
    return { ...record, error: `Not published: ${errorText(pr)}` };
  }
  const shown = { ...record, ...(evidence === undefined ? {} : { evidence }) };
  return merge instanceof Error
    ? {
        ...shown,
        prUrl: pr,
        status: RUN_STATUS.incomplete,
        error: `Not merged: ${errorText(merge)}`,
      }
    : {
        ...shown,
        prUrl: pr,
        ...(mainCheck === undefined ? {} : { mainCheck: recordedMainCheck(mainCheck) }),
      };
};
