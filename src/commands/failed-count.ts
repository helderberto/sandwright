import type { RunReport } from '#/summary';

// Runs that failed, or finished but couldn't be published.
export const failedCount = (reports: readonly RunReport[]) =>
  reports.filter(({ outcome, pr }) => outcome instanceof Error || pr instanceof Error).length;
