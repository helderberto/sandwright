import { statusLabel, type RunRecord } from '#/shared';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const age = ({ from, now }: { from: string; now: Date }) => {
  const ms = now.getTime() - new Date(from).getTime();
  if (ms >= DAY) {
    return `${Math.floor(ms / DAY)}d`;
  }
  if (ms >= HOUR) {
    return `${Math.floor(ms / HOUR)}h`;
  }
  return ms >= MINUTE ? `${Math.floor(ms / MINUTE)}m` : 'now';
};

const task = (record: RunRecord) =>
  record.issue === null ? record.name : `#${record.issue.number}`;

const table = (rows: readonly (readonly string[])[]) => {
  const widths = (rows[0] ?? []).map((_, i) => Math.max(...rows.map((row) => row[i]?.length ?? 0)));
  return rows.map((row) =>
    row.map((cell, i) => (i === row.length - 1 ? cell : cell.padEnd(widths[i] ?? 0))).join('  '),
  );
};

// One line a run, newest first as the records come, so an id is easy to find and copy.
export const formatRuns = ({
  records,
  now,
}: {
  records: readonly RunRecord[];
  now: Date;
}): readonly string[] => {
  if (records.length === 0) {
    return ['No runs in the last seven days. Start one with sandwright run.'];
  }
  return table([
    ['ID', 'STATUS', 'TASK', 'BRANCH', 'AGE'],
    ...records.map((record) => [
      record.id,
      record.resolvedAt === null ? statusLabel(record) : 'resolved',
      task(record),
      record.branch,
      age({ from: record.queuedAt, now }),
    ]),
  ]);
};
