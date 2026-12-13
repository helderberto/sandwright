import { statusLabel, triageRuns, type RunRecord } from '#/shared';
import {
  ATTENTION_MARK,
  COLUMN,
  COLUMNS,
  DROP_ORDER,
  GAP,
  NO_RUNS,
  RED,
  type Column,
} from './constants.ts';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

type Row = Readonly<Record<Column, string>>;

interface StatusOptions {
  readonly records: readonly RunRecord[];
  readonly now: Date;
  readonly width: number;
  readonly color: boolean;
}

const duration = (ms: number) => {
  if (ms >= HOUR) {
    const minutes = String(Math.floor((ms % HOUR) / MINUTE)).padStart(2, '0');
    return `${Math.floor(ms / HOUR)}h${minutes}m`;
  }
  return ms >= MINUTE ? `${Math.floor(ms / MINUTE)}m` : `${Math.floor(ms / SECOND)}s`;
};

const time = ({ record, now }: { record: RunRecord; now: Date }) => {
  if (record.startedAt === null) {
    return '-';
  }
  const end = record.finishedAt === null ? now.getTime() : new Date(record.finishedAt).getTime();
  return duration(Math.max(0, end - new Date(record.startedAt).getTime()));
};

const toRow = ({
  record,
  now,
  attention,
}: {
  record: RunRecord;
  now: Date;
  attention: boolean;
}): Row => ({
  status: `${attention ? ATTENTION_MARK : ' '} ${statusLabel(record)}`,
  task: record.issue === null ? record.name : `#${record.issue.number}`,
  repo: record.repo.split(/[\\/]/).findLast((part) => part !== '') ?? record.repo,
  branch: record.branch,
  time: time({ record, now }),
  commits: record.commits === null ? '-' : String(record.commits),
});

const HEADER: Row = { ...COLUMN, status: `  ${COLUMN.status}` };

type Widths = (column: Column) => number;

const widthsOf =
  (rows: readonly Row[]): Widths =>
  (column) =>
    Math.max(...rows.map((row) => row[column].length));

const lineWidth = ({ columns, widths }: { columns: readonly Column[]; widths: Widths }) =>
  columns.reduce((sum, column) => sum + widths(column), 0) + GAP.length * (columns.length - 1);

// Drops columns in DROP_ORDER until a line fits, so rows never wrap.
const fitColumns = ({ widths, width }: { widths: Widths; width: number }) =>
  DROP_ORDER.map((_, i) => DROP_ORDER.slice(0, i))
    .map((dropped) => COLUMNS.filter((column) => !dropped.includes(column)))
    .find((columns) => lineWidth({ columns, widths }) <= width) ??
  COLUMNS.filter((column) => !DROP_ORDER.includes(column));

const byNewest = (a: RunRecord, b: RunRecord) =>
  b.queuedAt.localeCompare(a.queuedAt) || a.id.localeCompare(b.id);

const batchesOf = (records: readonly RunRecord[]) => {
  const sorted = records.toSorted(byNewest);
  const ids = [...new Set(sorted.map((record) => record.batchId))];
  return ids.map((id) => ({ id, records: sorted.filter((record) => record.batchId === id) }));
};

export const formatStatus = ({ records, now, width, color }: StatusOptions): readonly string[] => {
  if (records.length === 0) {
    return [NO_RUNS];
  }
  const triage = triageRuns({ runs: records });
  const attention = (record: RunRecord) => triage.get(record.id)?.attention === true;
  const rows = records.map((record) => toRow({ record, now, attention: attention(record) }));
  const widths = widthsOf([HEADER, ...rows]);
  const columns = fitColumns({ widths, width });
  const line = (row: Row) =>
    columns
      .map((column, i) =>
        i === columns.length - 1 ? row[column] : row[column].padEnd(widths(column)),
      )
      .join(GAP)
      .slice(0, width);
  const runLine = (record: RunRecord) => {
    const text = line(toRow({ record, now, attention: attention(record) }));
    return color && attention(record) ? `${RED.open}${text}${RED.close}` : text;
  };
  const batches = batchesOf(records).flatMap((batch, i) => [
    ...(i === 0 ? [] : ['']),
    `Batch ${batch.id}`.slice(0, width),
    ...batch.records.map(runLine),
  ]);
  return [line(HEADER), ...batches];
};
