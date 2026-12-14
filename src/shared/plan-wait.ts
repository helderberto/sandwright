import { RUN_STATUS } from './constants.ts';
import type { RunRecord } from './types.ts';

// Starts the error of a run that posted its plan and waits for the owner to approve it.
export const PLAN_WAIT = 'Plan for approval: ';

export const PLAN_WAIT_REASON = 'Plan waiting for your approval';

export const isPlanWait = (run: Pick<RunRecord, 'status' | 'error'>): boolean =>
  run.status === RUN_STATUS.blocked && run.error?.startsWith(PLAN_WAIT) === true;
