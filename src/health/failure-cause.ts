import type { RunRecord } from '#/shared';

const TEST_FILE = /[\w./-]+\.(?:test|spec)\.[cm]?[jt]sx?/;
const CAUSE_LIMIT = 200;
const UNMERGED = /^Not merged: /;
const FAILURES = new Set<string>(['failed', 'incomplete', 'blocked']);

// Digits vary run to run, such as ids, ports and times, so they don't tell causes apart.
const normalised = (text: string) =>
  (text.split('\n')[0] ?? '')
    .toLowerCase()
    .replaceAll(/\d+/g, '#')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, CAUSE_LIMIT);

// A run can end done with its merge failed, as a restarted run does.
const endedDoneButUnmerged = ({ status, error }: RunRecord) =>
  status === 'done' && UNMERGED.test(error ?? '');

// What a failed, incomplete or blocked run stopped on, as one comparable line:
// the failing check and its first failing test file, else the normalised error.
// Null for any other run, and for a failure that names neither.
export const failureCause = (record: RunRecord): string | null => {
  if (!FAILURES.has(record.status) && !endedDoneButUnmerged(record)) {
    return null;
  }
  const check = record.handoff?.failedCheck ?? null;
  if (check !== null) {
    const file = TEST_FILE.exec(check.output)?.[0];
    const command = normalised(check.command);
    return file === undefined ? command : `${command}: ${file}`;
  }
  return record.error === null ? null : `error: ${normalised(record.error)}`;
};
