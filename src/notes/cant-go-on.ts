import { RUN_STATUS, type RunRecord } from '#/shared';

// Failed, out of passes, review not passed, or done but held back: a person must step in.
// A run you stopped needs no note: you know why.
export const cantGoOn = ({ status, error }: Pick<RunRecord, 'status' | 'error'>) =>
  status === RUN_STATUS.failed ||
  status === RUN_STATUS.incomplete ||
  (status === RUN_STATUS.done && error !== null);
