import type { StoredReport } from '#/report';
import { redact } from '#/shared';

// Titles and reasons come from issues and runs: mask them again before any device reads them.
export const redactReports = (reports: readonly StoredReport[]): readonly StoredReport[] =>
  reports.map(({ at, report }) => ({
    at,
    report: {
      ...report,
      needsYou: report.needsYou.map(redact),
      merged: report.merged.map((merge) => ({ ...merge, title: redact(merge.title) })),
      reverted: report.reverted.map((revert) => ({
        ...revert,
        title: redact(revert.title),
        reason: redact(revert.reason),
      })),
      flaky: report.flaky.map(redact),
    },
  }));
