import { EARLIER_END, RUN_STATUS, type Earlier, type EarlierEnd, type RunRecord } from '#/shared';
import { REVIEW_NOT_PASSED } from './constants.ts';

const IDLE = /idle for \d+ seconds/i;
const BUDGET = /^Budget exceeded/;
// Set when the agent said it was done, but publishing or merging failed after.
const LANDING = /^Not (?:merged|published):/;

const incompleteEnd = (record: RunRecord): EarlierEnd => {
  if (record.error === REVIEW_NOT_PASSED) {
    return EARLIER_END.reviewNotPassed;
  }
  if (LANDING.test(record.error ?? '')) {
    return EARLIER_END.done;
  }
  return record.handoff?.failedCheck == null ? EARLIER_END.outOfPasses : EARLIER_END.checkFailed;
};

const endOf = (record: RunRecord): EarlierEnd => {
  switch (record.status) {
    case RUN_STATUS.done:
      return EARLIER_END.done;
    case RUN_STATUS.incomplete:
      return incompleteEnd(record);
    case RUN_STATUS.stopped:
      return BUDGET.test(record.error ?? '') ? EARLIER_END.budget : EARLIER_END.stopped;
    case RUN_STATUS.blocked:
      return EARLIER_END.blocked;
    case RUN_STATUS.failed:
      return IDLE.test(record.error ?? '') ? EARLIER_END.idle : EARLIER_END.failed;
    default:
      // Interrupted, or left live by a process that is gone: sandwright restarted.
      return EARLIER_END.restart;
  }
};

// What the next run of a task learns from the record of the run before it.
export const earlierFrom = (record: RunRecord | null): Earlier | undefined => {
  if (record === null) {
    return undefined;
  }
  const ended = endOf(record);
  return {
    note: record.handoff?.note ?? '',
    ended,
    failedCheck: ended === EARLIER_END.checkFailed ? (record.handoff?.failedCheck ?? null) : null,
    error: ended === EARLIER_END.failed || ended === EARLIER_END.blocked ? record.error : null,
  };
};
