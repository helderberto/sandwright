import type { RunRecord } from '#/shared';
import { parseRunRecord } from './parse-run-record.ts';

const record: RunRecord = {
  version: 1,
  id: 'sandwright-42-sort-20261205-0930',
  sessionId: null,
  worktree: '/home/me/app/.sandcastle/worktrees/x',
  updatedAt: '2026-12-05T10:00:00.000Z',
  batchId: '20261205-0930',
  name: '42-sort',
  repo: '/home/me/app',
  branch: 'sandwright/42-sort-20261205-0930',
  brief: '',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: { number: 42, title: 'Sort' },
  status: 'done',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:01.000Z',
  finishedAt: '2026-12-05T10:00:00.000Z',
  commits: 2,
  error: null,
  prUrl: 'https://github.com/me/app/pull/9',
  logPath: '/home/me/.local/state/sandwright/logs/42-sort-20261205-0930.log',
  pid: 4242,
  issueUrl: 'https://github.com/me/app/issues/42',
  base: { branch: 'main', sha: 'abc123' },
  batch: {
    position: 2,
    size: 8,
    merge: true,
    budgetEndsAt: '2026-12-05T12:30:00.000Z',
    budget: { ms: 7_200_000, source: 'project' },
  },
  lineage: { kind: 'retry', runId: 'sandwright-42-sort-20261204-0930' },
  resume: { count: 1, gapMs: 3_600_000 },
  origin: 'retry',
  usage: { inputTokens: 1200, outputTokens: 300 },
  resolvedAt: '2026-12-06T09:00:00.000Z',
  resolvedReason: 'fixed in 0.10.1',
  resumesAt: null,
  currentPass: 2,
  passes: [
    {
      number: 1,
      reason: 'first',
      prompt: 'Sort the list.',
      startedAt: '2026-12-05T09:30:02.000Z',
      endedAt: '2026-12-05T09:45:00.000Z',
      ended: 'handoff',
      contextSize: 142_000,
    },
    {
      number: 2,
      reason: 'check-failed',
      prompt: 'Sort the list.\n\n## A check failed',
      startedAt: '2026-12-05T09:46:00.000Z',
      endedAt: null,
      ended: null,
      contextSize: null,
    },
  ],
  phase: 'checking',
  phaseSince: '2026-12-05T09:50:00.000Z',
  phaseDetail: 'npm test, 2 of 3',
  timeline: [
    { phase: 'setup', since: '2026-12-05T09:30:01.000Z' },
    { phase: 'working', since: '2026-12-05T09:30:02.000Z' },
    { phase: 'checking', since: '2026-12-05T09:50:00.000Z' },
  ],
  lastActivityAt: '2026-12-05T09:51:00.000Z',
  activity: 'Running npm test',
  waitingFor: { reason: 'machine', limit: 3 },
  reviews: [],
  reviewAgent: null,
  reviewModel: 'claude-sonnet-5-5',
  proposal: 'Add `timeout-minutes: 30` to the CI job.',
  needsYou: [],
  blockedHosts: [],
  mainCheck: null,
  failFirst: null,
  handoff: null,
  note: { text: 'The fixture is stale.', addedAt: '2026-12-05T09:29:00.000Z' },
  diff: {
    files: [{ path: 'src/login.ts', added: 12, removed: 3 }],
    added: 12,
    removed: 3,
    compareUrl: 'https://github.com/me/app/compare/main...sandwright/fix-login',
  },
  revert: null,
};

const NEW_FIELDS = {
  issueUrl: undefined,
  base: undefined,
  batch: undefined,
  lineage: undefined,
  resume: undefined,
  origin: undefined,
  usage: undefined,
  resolvedAt: undefined,
  resolvedReason: undefined,
  resumesAt: undefined,
  currentPass: undefined,
  passes: undefined,
  phase: undefined,
  phaseSince: undefined,
  phaseDetail: undefined,
  timeline: undefined,
  lastActivityAt: undefined,
  activity: undefined,
  waitingFor: undefined,
  reviewModel: undefined,
  agent: undefined,
  proposal: undefined,
  mainCheck: undefined,
  note: undefined,
  diff: undefined,
  revert: undefined,
};

describe('parseRunRecord', () => {
  it('accepts a whole record and keeps only its fields', () => {
    expect(parseRunRecord({ ...record, extra: true })).toEqual(record);
  });

  it('accepts a record with no issue and nothing finished', () => {
    const queued = {
      ...record,
      issue: null,
      status: 'queued',
      startedAt: null,
      finishedAt: null,
      commits: null,
      prUrl: null,
    };

    expect(parseRunRecord(queued)).toEqual(queued);
  });

  it('reads a record from before the drawer and resolve fields as having none', () => {
    expect(parseRunRecord({ ...record, ...NEW_FIELDS })).toEqual({
      ...record,
      issueUrl: null,
      base: null,
      batch: null,
      lineage: null,
      resume: null,
      origin: null,
      usage: null,
      resolvedAt: null,
      resolvedReason: null,
      resumesAt: null,
      currentPass: null,
      passes: [],
      phase: null,
      phaseSince: null,
      phaseDetail: null,
      timeline: [],
      lastActivityAt: null,
      activity: null,
      waitingFor: null,
      reviewModel: null,
      agent: null,
      proposal: null,
      needsYou: [],
      blockedHosts: [],
      note: null,
      diff: null,
      revert: null,
    });
  });

  it('reads a malformed note as none', () => {
    expect(parseRunRecord({ ...record, note: { text: 3 } })).toEqual({ ...record, note: null });
  });

  it('accepts a paused run with the time it resumes', () => {
    const paused = { ...record, status: 'paused', resumesAt: '2026-12-05T18:00:00.000Z' };

    expect(parseRunRecord(paused)).toEqual(paused);
  });

  it('accepts a record with no passes yet', () => {
    const queued = { ...record, status: 'queued', currentPass: null, passes: [] };

    expect(parseRunRecord(queued)).toEqual(queued);
  });

  it.each([
    ['not a list', 'many'],
    ['a pass without a prompt', [{ ...record.passes[0], prompt: undefined }]],
    ['a pass with an unknown reason', [{ ...record.passes[0], reason: 'bored' }]],
  ])('reads passes that are %s as none, keeping the record', (_, passes) => {
    expect(parseRunRecord({ ...record, passes })).toEqual({ ...record, passes: [] });
  });

  it('reads a malformed batch budget as none, keeping the batch', () => {
    const batch = { ...record.batch, budget: { ms: '2h', source: 'project' } };

    expect(parseRunRecord({ ...record, batch })?.batch).toEqual({ ...record.batch, budget: null });
  });

  it('reads a malformed timeline as none, keeping the record', () => {
    const timeline = [{ phase: 'napping', since: '2026-12-05' }];

    expect(parseRunRecord({ ...record, timeline })).toEqual({ ...record, timeline: [] });
  });

  it('drops a malformed current pass, keeping the record', () => {
    const parsed = parseRunRecord({ ...record, currentPass: '2' });

    expect(parsed).toEqual({ ...record, currentPass: null });
  });
});
