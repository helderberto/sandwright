import type { RunRecord } from '#/shared';
import { recordOutcome } from './record-outcome.ts';
import type { EvalCase } from './types.ts';

export type Frozen =
  { readonly ok: true; readonly case: EvalCase } | { readonly ok: false; readonly reason: string };

export const freezeCase = ({ record, body }: { record: RunRecord; body: string }): Frozen => {
  if (record.status !== 'done') {
    return {
      ok: false,
      reason: `Run ${record.id} is ${record.status}: only a done run has a good outcome to freeze.`,
    };
  }
  if (record.issue === null) {
    return { ok: false, reason: `Run ${record.id} has no issue to freeze.` };
  }
  if (record.base === null) {
    return { ok: false, reason: `Run ${record.id} recorded no base commit.` };
  }
  return {
    ok: true,
    case: {
      issue: { number: record.issue.number, title: record.issue.title, body },
      base: { sha: record.base.sha, branch: record.base.branch },
      outcome: recordOutcome(record),
      sourceRun: record.id,
    },
  };
};
