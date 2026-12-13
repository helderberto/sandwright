import {
  overlapsOf,
  shortRunId,
  statusLabel,
  triageRuns,
  type LinkStates,
  type RunRecord,
  type RunTriage,
} from '#/shared';
import { allowedActions } from './allowed-actions.ts';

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

interface TriagedRecord {
  readonly record: RunRecord;
  readonly triage: RunTriage | undefined;
}

const earlierText = (count: number) => (count === 1 ? '1 earlier try' : `${count} earlier tries`);

const taskText = ({ record, triage }: TriagedRecord) => {
  const count = triage?.earlier.length ?? 0;
  return count === 0 ? task(record) : `${task(record)} (${earlierText(count)})`;
};

const statusText = ({
  record,
  triage,
  overlaps,
}: TriagedRecord & { overlaps: readonly string[] }) => {
  const text = baseStatusText({ record, triage });
  return overlaps.length === 0 ? text : `${text} (overlaps ${overlaps.join(', ')})`;
};

const baseStatusText = ({ record, triage }: TriagedRecord) => {
  if (record.resolvedAt !== null) {
    return 'resolved';
  }
  return (triage?.supersededBy ?? null) === null ? statusLabel(record) : 'superseded';
};

const needsYouText = (triage: RunTriage | undefined) =>
  triage?.needsYou == null ? '-' : `${triage.needsYou.action}: ${triage.needsYou.reason}`;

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
  states,
}: {
  records: readonly RunRecord[];
  now: Date;
  states?: LinkStates;
}): readonly string[] => {
  if (records.length === 0) {
    return ['No runs in the last seven days. Start one with sandwright run.'];
  }
  const triage = triageRuns({ runs: records, states });
  const overlaps = overlapsOf(records);
  const overlapping = (id: string) => [
    ...new Set(overlaps.filter(({ runId }) => runId === id).map(({ otherLabel }) => otherLabel)),
  ];
  return table([
    ['ID', 'STATUS', 'ORIGIN', 'TASK', 'BRANCH', 'AGE', 'NEEDS YOU'],
    ...records.map((record) => [
      shortRunId(record.id),
      statusText({ record, triage: triage.get(record.id), overlaps: overlapping(record.id) }),
      record.origin ?? '-',
      taskText({ record, triage: triage.get(record.id) }),
      record.branch,
      age({ from: record.queuedAt, now }),
      needsYouText(triage.get(record.id)),
    ]),
  ]);
};

// sandwright runs --json: each record with what it allows now and its triage, as the dashboard serves.
export const runsJson = ({
  records,
  isAlive,
  states,
}: {
  records: readonly RunRecord[];
  isAlive: (pid: number) => boolean;
  states?: LinkStates;
}) => {
  const triage = triageRuns({ runs: records, states });
  return records.map((record) => ({
    ...record,
    shortId: shortRunId(record.id),
    actions: allowedActions(record, isAlive),
    triage: triage.get(record.id),
  }));
};
