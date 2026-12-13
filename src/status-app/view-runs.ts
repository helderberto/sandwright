import { allowedActions } from '#/actions';
import type { RunRecord as ViewRun } from '#/run-view';
import { type RunRecord, triageRuns } from '#/shared';

const ALONE = { attention: false, needsYou: null, earlier: [], supersededBy: null };

// The records as the run view reads them, with what the dashboard serves beside each.
export const viewRuns = ({
  records,
  isAlive,
}: {
  readonly records: readonly RunRecord[];
  readonly isAlive: (pid: number) => boolean;
}): readonly ViewRun[] => {
  const triage = triageRuns({ runs: records });
  return records.map((record) => ({
    ...record,
    allowedActions: allowedActions(record, isAlive),
    triage: triage.get(record.id) ?? ALONE,
  }));
};
