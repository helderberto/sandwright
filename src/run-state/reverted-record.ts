import type { MainCheck, RunRecord } from '#/shared';

// Keeps a revert's pull request and reason on the run it undid, for the morning report.
export const revertedRecord = ({
  record,
  check,
  at,
}: {
  record: RunRecord;
  check: MainCheck | undefined;
  at: string;
}): RunRecord =>
  typeof check?.revert === 'string' && check.failed !== undefined
    ? { ...record, revert: { url: check.revert, reason: `${check.failed.command} failed`, at } }
    : record;
