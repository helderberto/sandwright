import { RUN_ID_PATTERN } from '#/run-state';
import { TASK_STATUS } from './constants.ts';
import type { BatchFile, BatchOptions, BatchTask } from './types.ts';

type Fields = Readonly<Record<string, unknown>>;

const STATUSES: readonly unknown[] = Object.values(TASK_STATUS);

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isStringOrNull = (value: unknown) => value === null || isString(value);

const isTask = (value: unknown): value is BatchTask =>
  isObject(value) &&
  isString(value.runId) &&
  RUN_ID_PATTERN.test(value.runId) &&
  STATUSES.includes(value.status);

const isOptions = (value: unknown): value is BatchOptions =>
  isObject(value) &&
  isNumber(value.parallel) &&
  typeof value.merge === 'boolean' &&
  (value.budgetMs === null || isNumber(value.budgetMs)) &&
  typeof value.watch === 'boolean';

const isWhole = (value: Fields) =>
  isString(value.id) &&
  RUN_ID_PATTERN.test(value.id) &&
  isNumber(value.pid) &&
  isString(value.cwd) &&
  Array.isArray(value.argv) &&
  value.argv.every(isString) &&
  isOptions(value.options) &&
  isString(value.startedAt) &&
  isString(value.updatedAt) &&
  Array.isArray(value.tasks) &&
  value.tasks.every(isTask) &&
  typeof value.stopped === 'boolean' &&
  isStringOrNull(value.endedAt) &&
  isStringOrNull(value.resumedAt);

const parseResume = (value: unknown) =>
  isObject(value) && isNumber(value.count) && isNumber(value.gapMs)
    ? { count: value.count, gapMs: value.gapMs }
    : null;

// Another version may have written it, or a crash cut it short: accept only a whole batch.
export const parseBatchFile = (value: unknown): BatchFile | null => {
  if (!isObject(value) || !isWhole(value)) {
    return null;
  }
  const batch = value as unknown as BatchFile;
  return {
    id: batch.id,
    pid: batch.pid,
    cwd: batch.cwd,
    argv: batch.argv,
    options: {
      parallel: batch.options.parallel,
      merge: batch.options.merge,
      budgetMs: batch.options.budgetMs,
      watch: batch.options.watch,
    },
    startedAt: batch.startedAt,
    updatedAt: batch.updatedAt,
    tasks: batch.tasks.map(({ runId, status }) => ({ runId, status })),
    stopped: batch.stopped,
    endedAt: batch.endedAt,
    resumedAt: batch.resumedAt,
    resume: parseResume(value.resume),
    nextCheckAt: isString(value.nextCheckAt) ? value.nextCheckAt : null,
  };
};
