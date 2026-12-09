import { finishedRecord, queuedRecord, runId, startedRecord } from './run-record.ts';

const job: Parameters<typeof queuedRecord>[0]['job'] = {
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-20261205-0930',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  agent: 'codex',
  model: 'claude-opus-5-5',
  sandbox: 'bwrap',
  maxIterations: 10,
  issue: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
  review: false,
  reviewModel: 'claude-opus-5-5',
};

const RUN = {
  batchId: '20261205-0930',
  pid: 4242,
  now: '2026-12-05T09:30:00.000Z',
  base: { branch: 'main', sha: 'abc123' },
  batch: { position: 2, size: 8, merge: false, budgetEndsAt: null, budget: null },
  lineage: null,
  resume: null,
  origin: 'brief',
} as const;

const queued = queuedRecord({ job, run: RUN });
const running = startedRecord({ record: queued, now: '2026-12-05T09:31:00.000Z' });
const finishedAt = '2026-12-05T10:00:00.000Z';

describe('runId', () => {
  it('turns the branch into a file-safe id', () => {
    expect(runId('sandwright/fix-login-20261205-0930')).toBe('sandwright-fix-login-20261205-0930');
  });
});

describe('queuedRecord', () => {
  it('describes a planned job that has not started', () => {
    expect(queued).toEqual({
      id: 'sandwright-fix-login-20261205-0930',
      batchId: '20261205-0930',
      name: 'fix-login',
      repo: '/home/me/app',
      branch: 'sandwright/fix-login-20261205-0930',
      brief: '/home/me/app/.sandwright/briefs/fix-login.md',
      agent: 'codex',
      model: 'claude-opus-5-5',
      sandbox: 'bwrap',
      maxIterations: 10,
      issue: null,
      status: 'queued',
      queuedAt: '2026-12-05T09:30:00.000Z',
      startedAt: null,
      finishedAt: null,
      commits: null,
      error: null,
      prUrl: null,
      logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
      pid: 4242,
      issueUrl: null,
      base: { branch: 'main', sha: 'abc123' },
      batch: { position: 2, size: 8, merge: false, budgetEndsAt: null, budget: null },
      lineage: null,
      resume: null,
      origin: 'brief',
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
      reviews: [],
      reviewModel: null,
      proposal: null,
      needsYou: [],
      failFirst: null,
      handoff: null,
      note: null,
      diff: null,
    });
  });

  it('keeps the note a continue gave, with when it was added, so the passes show who got it', () => {
    const note = { text: 'The fixture is stale.', addedAt: '2026-12-05T09:29:00.000Z' };

    expect(queuedRecord({ job: { ...job, note }, run: RUN }).note).toEqual(note);
  });

  it('leaves the brief empty for an issue, whose prompt sandwright writes itself', () => {
    const record = queuedRecord({
      job: {
        ...job,
        issue: { number: 42, title: 'Sort', url: 'https://github.com/me/app/issues/42' },
      },
      run: {
        batchId: 's',
        pid: 1,
        now: '2026-12-05T09:30:00.000Z',
        base: null,
        batch: null,
        lineage: { kind: 'retry', runId: 'sandwright-42-sort-20261204-0930' },
        resume: { count: 1, gapMs: 60_000 },
        origin: 'brief',
      },
    });

    expect(record).toMatchObject({
      brief: '',
      issue: { number: 42, title: 'Sort' },
      issueUrl: 'https://github.com/me/app/issues/42',
      lineage: { kind: 'retry', runId: 'sandwright-42-sort-20261204-0930' },
      resume: { count: 1, gapMs: 60_000 },
      origin: 'brief',
    });
  });
});

describe('startedRecord', () => {
  it('marks the record running from now', () => {
    expect(running).toMatchObject({ status: 'running', startedAt: '2026-12-05T09:31:00.000Z' });
  });
});

describe('finishedRecord', () => {
  const finish = (outcome: Parameters<typeof finishedRecord>[0]['outcome'], aborted = false) =>
    finishedRecord({ record: running, outcome, aborted, now: finishedAt });

  it('is done when the agent completed', () => {
    expect(finish({ commits: 3, completed: true })).toMatchObject({
      status: 'done',
      commits: 3,
      error: null,
      finishedAt,
    });
  });

  it('stays done and keeps the criteria only a person can check, secrets masked', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const record = finish({
      commits: 3,
      completed: true,
      needsYou: ['Run it on a Mac', `Use ${token}`],
    });

    expect(record).toMatchObject({ status: 'done', error: null });
    expect(record.needsYou).toHaveLength(2);
    expect(record.needsYou[0]).toBe('Run it on a Mac');
    expect(record.needsYou.join(' ')).not.toContain(token);
  });

  it('keeps the tokens the agent reported', () => {
    const usage = { inputTokens: 1200, outputTokens: 300 };

    expect(finish({ commits: 1, completed: true, usage })).toMatchObject({ usage });
  });

  it('keeps no usage when the agent reported none', () => {
    expect(finish({ commits: 1, completed: true })).toMatchObject({ usage: null });
  });

  it('ends a pass still open, as the run ends', () => {
    const pass = {
      number: 1,
      reason: 'first',
      prompt: 'Fix the login.',
      startedAt: '2026-12-05T09:31:00.000Z',
      ended: null,
      contextSize: null,
    } as const;
    const record = { ...running, currentPass: 1, passes: [{ ...pass, endedAt: null }] };

    expect(
      finishedRecord({ record, outcome: new Error('Stopped'), aborted: true, now: finishedAt }),
    ).toMatchObject({ currentPass: 1, passes: [{ ...pass, endedAt: finishedAt }] });
  });

  it('is incomplete when the agent ran out of iterations', () => {
    expect(finish({ commits: 1, completed: false })).toMatchObject({
      status: 'incomplete',
      commits: 1,
    });
  });

  it('is failed on an error, with secrets masked', () => {
    expect(finish(new Error('push to https://me:ghp_abc123@github.com failed'))).toMatchObject({
      status: 'failed',
      commits: null,
      error: 'push to https://***@github.com failed',
    });
  });

  it('is stopped when the batch was aborted', () => {
    expect(finish(new Error('Stopped with Ctrl-C'), true)).toMatchObject({
      status: 'stopped',
      error: 'Stopped with Ctrl-C',
    });
  });

  it('names an exceeded budget', () => {
    const timeout = Object.assign(new Error('The operation was aborted due to timeout'), {
      name: 'TimeoutError',
    });

    expect(finish(timeout, true)).toMatchObject({ status: 'stopped', error: 'Budget exceeded' });
  });

  it('keeps a completed run done even if the batch was aborted after it', () => {
    expect(finish({ commits: 2, completed: true }, true)).toMatchObject({ status: 'done' });
  });

  it('is stopped when an unfinished run returns after an abort', () => {
    expect(finish({ commits: 0, completed: false }, true)).toMatchObject({
      status: 'stopped',
      commits: 0,
    });
  });
});
