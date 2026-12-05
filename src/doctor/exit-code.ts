import { CHECK_STATUS } from './constants.ts';
import type { CheckResult } from './types.ts';

// Warnings don't fail doctor: only a check that would stop a run does.
export const exitCode = (results: readonly CheckResult[]) =>
  results.some(({ status }) => status === CHECK_STATUS.fail) ? 1 : 0;
