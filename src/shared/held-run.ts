import { RUN_STATUS } from './constants.ts';
import type { RunRecord } from './types.ts';

export const NOT_PUBLISHED = 'Not published: ';

// A done run whose branch sandwright did not push: a person has to look at it.
export const isHeld = (run: Pick<RunRecord, 'status' | 'error'>): boolean =>
  run.status === RUN_STATUS.done && run.error?.startsWith(NOT_PUBLISHED) === true;
