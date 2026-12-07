import { isReviewNotPassed, withLiveness } from '#/run-state';
import { RUN_STATUS, type RunRecord } from '#/shared';
import { ACTION, LIVE_STATUSES } from './constants.ts';
import { resolveRefusal } from './resolve-run.ts';
import type { ActionName } from './types.ts';

const LIVE: readonly ActionName[] = [ACTION.stop, ACTION.stopBatch];
const DONE: readonly ActionName[] = [ACTION.retry, ACTION.discard];
const UNFINISHED: readonly ActionName[] = [ACTION.continue, ACTION.retry, ACTION.discard];

const approval = (record: RunRecord): readonly ActionName[] =>
  isReviewNotPassed(record) && record.issue !== null ? [ACTION.approve] : [];

const resolution = (record: RunRecord): readonly ActionName[] => {
  if (record.resolvedAt !== null) {
    return [ACTION.unresolve];
  }
  return resolveRefusal(record) === null ? [ACTION.resolve] : [];
};

// What a record allows right now, for buttons and tools to offer. Each action still checks again.
export const allowedActions = (
  record: RunRecord,
  isAlive: (pid: number) => boolean,
): readonly ActionName[] => {
  const live = withLiveness({ record, isAlive });
  if (LIVE_STATUSES.includes(live.status)) {
    return LIVE;
  }
  const allowed = [
    ...(live.status === RUN_STATUS.done ? DONE : UNFINISHED),
    ...approval(live),
    ...resolution(live),
  ];
  // A retry would open a second pull request for the same task.
  return record.prUrl === null ? allowed : allowed.filter((action) => action !== ACTION.retry);
};
