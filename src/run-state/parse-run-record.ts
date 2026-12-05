import { RUN_STATUS, SANDBOXES, type IssueRef, type RunRecord } from '#/shared';
import { RUN_ID_PATTERN } from './constants.ts';

const STATUSES: readonly unknown[] = Object.values(RUN_STATUS);
const SANDBOX_NAMES: readonly unknown[] = SANDBOXES;

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const isStringOrNull = (value: unknown): value is string | null =>
  value === null || isString(value);

const parseIssue = (value: unknown): IssueRef | null | undefined => {
  if (value === null) {
    return null;
  }
  return isObject(value) && isNumber(value.number) && isString(value.title)
    ? { number: value.number, title: value.title }
    : undefined;
};

const hasStrings = (fields: Fields) =>
  ['batchId', 'name', 'repo', 'branch', 'brief', 'model', 'queuedAt', 'logPath'].every((key) =>
    isString(fields[key]),
  ) && ['startedAt', 'finishedAt', 'error', 'prUrl'].every((key) => isStringOrNull(fields[key]));

// Files on disk may come from another version, or be cut short: accept only a whole record.
export const parseRunRecord = (value: unknown): RunRecord | null => {
  if (!isObject(value) || !isString(value.id) || !RUN_ID_PATTERN.test(value.id)) {
    return null;
  }
  const issue = parseIssue(value.issue);
  const valid =
    hasStrings(value) &&
    issue !== undefined &&
    STATUSES.includes(value.status) &&
    SANDBOX_NAMES.includes(value.sandbox) &&
    isNumber(value.maxIterations) &&
    isNumber(value.pid) &&
    (value.commits === null || isNumber(value.commits));
  if (!valid) {
    return null;
  }
  const record = value as unknown as RunRecord;
  return {
    id: record.id,
    batchId: record.batchId,
    name: record.name,
    repo: record.repo,
    branch: record.branch,
    brief: record.brief,
    model: record.model,
    sandbox: record.sandbox,
    maxIterations: record.maxIterations,
    issue,
    status: record.status,
    queuedAt: record.queuedAt,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
    commits: record.commits,
    error: record.error,
    prUrl: record.prUrl,
    logPath: record.logPath,
    pid: record.pid,
  };
};

export const newestFirst = (records: readonly RunRecord[]): readonly RunRecord[] =>
  [...records].sort((a, b) => b.queuedAt.localeCompare(a.queuedAt) || a.id.localeCompare(b.id));
