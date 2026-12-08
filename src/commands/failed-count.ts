import { NotStartedError } from '#/shared';
import type { RunReport } from '#/summary';

// Runs that failed, or finished but couldn't be published. A run the budget never started didn't fail.
export const failedCount = (reports: readonly RunReport[]) =>
  reports.filter(
    ({ outcome, pr }) =>
      (outcome instanceof Error && !(outcome instanceof NotStartedError)) || pr instanceof Error,
  ).length;
