import { DOCTOR_HINT, isSetupError } from '#/doctor';
import type { RunBudget } from '#/shared';
import { formatSummary, type RunReport } from '#/summary';

// What a batch prints when it ends, with the doctor hint when a run failed on its setup.
export const batchSummary = ({
  reports,
  budget,
  skipped,
}: {
  reports: readonly RunReport[];
  budget: RunBudget | null;
  skipped: readonly string[];
}) =>
  [
    ...formatSummary(reports, budget),
    ...skipped,
    ...(reports.some(({ outcome }) => outcome instanceof Error && isSetupError(outcome.message))
      ? [DOCTOR_HINT]
      : []),
  ].join('\n');
