import {
  AGENTS,
  PASS_END,
  PASS_REASON,
  RUN_FILE_VERSION,
  RUN_ORIGINS,
  RUN_PHASE,
  RUN_STATUS,
  SANDBOXES,
  type AgentName,
  type IssueRef,
  type LineageKind,
  type RunBase,
  type RunBatch,
  type RunLineage,
  type RunOrigin,
  type RunPass,
  type RunPhase,
  type RunPhaseEntry,
  type RunResume,
  type RunRecord,
  type Usage,
  worktreeOf,
  type FailFirstResult,
} from '#/shared';
import { RUN_ID_PATTERN } from './constants.ts';
import { parseBudget } from './parse-budget.ts';
import { parseDiff } from './parse-diff.ts';
import { parseHandoff } from './parse-handoff.ts';
import { parseNote } from './parse-note.ts';
import { parseReviews } from './parse-reviews.ts';
import { parseWait } from './parse-wait.ts';

const STATUSES: readonly unknown[] = Object.values(RUN_STATUS);
const SANDBOX_NAMES: readonly unknown[] = SANDBOXES;
const PASS_REASONS: readonly unknown[] = Object.values(PASS_REASON);
const PASS_ENDS: readonly unknown[] = Object.values(PASS_END);
const PHASES: readonly unknown[] = Object.values(RUN_PHASE);
const ORIGINS: readonly unknown[] = RUN_ORIGINS;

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

const isLineageKind = (value: unknown): value is LineageKind =>
  value === 'retry' || value === 'continue';

const parseBase = (value: unknown): RunBase | null =>
  isObject(value) && isString(value.branch) && isString(value.sha)
    ? { branch: value.branch, sha: value.sha }
    : null;

const parseBatch = (value: unknown): RunBatch | null =>
  isObject(value) &&
  isNumber(value.position) &&
  isNumber(value.size) &&
  typeof value.merge === 'boolean' &&
  isStringOrNull(value.budgetEndsAt)
    ? {
        position: value.position,
        size: value.size,
        merge: value.merge,
        budgetEndsAt: value.budgetEndsAt,
        budget: parseBudget(value.budget),
      }
    : null;

const parseLineage = (value: unknown): RunLineage | null =>
  isObject(value) && isLineageKind(value.kind) && isString(value.runId)
    ? { kind: value.kind, runId: value.runId }
    : null;

const isAgent = (value: unknown): value is AgentName => AGENTS.some((agent) => agent === value);

const isOrigin = (value: unknown): value is RunOrigin => ORIGINS.includes(value);

const parseResume = (value: unknown): RunResume | null =>
  isObject(value) && isNumber(value.count) && isNumber(value.gapMs)
    ? { count: value.count, gapMs: value.gapMs }
    : null;

const parseUsage = (value: unknown): Usage | null =>
  isObject(value) && isNumber(value.inputTokens) && isNumber(value.outputTokens)
    ? { inputTokens: value.inputTokens, outputTokens: value.outputTokens }
    : null;

const parseFailFirst = (value: unknown): FailFirstResult | null =>
  isObject(value) && isNumber(value.failed) && isNumber(value.total)
    ? { failed: value.failed, total: value.total }
    : null;

const isPass = (value: unknown): value is RunPass =>
  isObject(value) &&
  isNumber(value.number) &&
  PASS_REASONS.includes(value.reason) &&
  isString(value.prompt) &&
  isString(value.startedAt) &&
  isStringOrNull(value.endedAt);

// All or none: a list with one bad pass can't say which pass is which.
const parsePasses = (value: unknown): readonly RunPass[] =>
  Array.isArray(value) && value.every(isPass)
    ? value.map((pass: RunPass) => ({
        number: pass.number,
        reason: pass.reason,
        prompt: pass.prompt,
        startedAt: pass.startedAt,
        endedAt: pass.endedAt,
        ended: PASS_ENDS.includes(pass.ended) ? pass.ended : null,
        contextSize: isNumber(pass.contextSize) ? pass.contextSize : null,
        ...(isNumber(pass.costUsd) ? { costUsd: pass.costUsd } : {}),
      }))
    : [];

const isPhase = (value: unknown): value is RunPhase => PHASES.includes(value);

const isPhaseEntry = (value: unknown): value is RunPhaseEntry =>
  isObject(value) && isPhase(value.phase) && isString(value.since);

const parseTimeline = (value: unknown): readonly RunPhaseEntry[] =>
  Array.isArray(value) && value.every(isPhaseEntry)
    ? value.map((entry: RunPhaseEntry) => ({ phase: entry.phase, since: entry.since }))
    : [];

const stringOrNull = (value: unknown) => (isString(value) ? value : null);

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
    (value.version === undefined || value.version === RUN_FILE_VERSION) &&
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
    version: RUN_FILE_VERSION,
    id: record.id,
    batchId: record.batchId,
    name: record.name,
    repo: record.repo,
    branch: record.branch,
    brief: record.brief,
    agent: isAgent(value.agent) ? value.agent : null,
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
    // Records written before the run file had none of these.
    sessionId: stringOrNull(value.sessionId),
    worktree: isString(value.worktree) ? value.worktree : worktreeOf(record),
    updatedAt: isString(value.updatedAt)
      ? value.updatedAt
      : (record.finishedAt ?? record.startedAt ?? record.queuedAt),
    // Added later: a record without them, or with them malformed, still shows.
    issueUrl: isString(value.issueUrl) ? value.issueUrl : null,
    base: parseBase(value.base),
    batch: parseBatch(value.batch),
    lineage: parseLineage(value.lineage),
    resume: parseResume(value.resume),
    origin: isOrigin(value.origin) ? value.origin : null,
    usage: parseUsage(value.usage),
    resolvedAt: isString(value.resolvedAt) ? value.resolvedAt : null,
    resolvedReason: isString(value.resolvedReason) ? value.resolvedReason : null,
    resumesAt: isString(value.resumesAt) ? value.resumesAt : null,
    currentPass: isNumber(value.currentPass) ? value.currentPass : null,
    passes: parsePasses(value.passes),
    phase: isPhase(value.phase) ? value.phase : null,
    phaseSince: stringOrNull(value.phaseSince),
    phaseDetail: stringOrNull(value.phaseDetail),
    timeline: parseTimeline(value.timeline),
    lastActivityAt: stringOrNull(value.lastActivityAt),
    activity: stringOrNull(value.activity),
    waitingFor: parseWait(value.waitingFor),
    reviews: parseReviews(value.reviews),
    reviewModel: stringOrNull(value.reviewModel),
    proposal: stringOrNull(value.proposal),
    needsYou: Array.isArray(value.needsYou) ? value.needsYou.filter(isString) : [],
    failFirst: parseFailFirst(value.failFirst),
    handoff: parseHandoff(value.handoff),
    note: parseNote(value.note),
    diff: parseDiff(value.diff),
  };
};

export const newestFirst = (records: readonly RunRecord[]): readonly RunRecord[] =>
  [...records].sort((a, b) => b.queuedAt.localeCompare(a.queuedAt) || a.id.localeCompare(b.id));
