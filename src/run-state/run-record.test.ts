import type { Job, RunRecord } from '#/shared';
import {
  finishedRecord,
  publishedRecord,
  queuedRecord,
  runId,
  startedRecord,
  withLiveness,
} from './run-record.ts';

const job: Pick<
  Job,
  'name' | 'repo' | 'branch' | 'brief' | 'model' | 'sandbox' | 'maxIterations' | 'issue' | 'logPath'
> = {
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-20261205-0930',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  model: 'claude-opus-5-5',
  sandbox: 'bwrap',
  maxIterations: 10,
  issue: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
};

const queued = queuedRecord({
  job,
  run: {
    batchId: '20261205-0930',
    pid: 4242,
    now: '2026-12-05T09:30:00.000Z',
    base: { branch: 'main', sha: 'abc123' },
    batch: { position: 2, size: 8, merge: false, budgetEndsAt: null },
    lineage: null,
  },
});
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
      batch: { position: 2, size: 8, merge: false, budgetEndsAt: null },
      lineage: null,
      usage: null,
      resolvedAt: null,
      resolvedReason: null,
      currentPass: null,
      passes: [],
    });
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
      },
    });

    expect(record).toMatchObject({
      brief: '',
      issue: { number: 42, title: 'Sort' },
      issueUrl: 'https://github.com/me/app/issues/42',
      lineage: { kind: 'retry', runId: 'sandwright-42-sort-20261204-0930' },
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

describe('publishedRecord', () => {
  const done: RunRecord = { ...running, status: 'done' };

  it('keeps the pull request URL', () => {
    expect(publishedRecord({ record: done, pr: 'https://github.com/me/app/pull/9' })).toEqual({
      ...done,
      prUrl: 'https://github.com/me/app/pull/9',
    });
  });

  it('records why publishing failed, masked', () => {
    expect(publishedRecord({ record: done, pr: new Error('denied ghp_abc123') })).toEqual({
      ...done,
      error: 'Not published: denied ***',
    });
  });

  it('leaves a run that was not published as it is', () => {
    expect(publishedRecord({ record: done, pr: undefined })).toBe(done);
  });
});

describe('withLiveness', () => {
  it('marks an active record interrupted when its process is gone', () => {
    expect(withLiveness({ record: running, isAlive: () => false }).status).toBe('interrupted');
    expect(withLiveness({ record: queued, isAlive: () => false }).status).toBe('interrupted');
  });

  it('leaves an active record whose process lives', () => {
    expect(withLiveness({ record: running, isAlive: (pid) => pid === 4242 })).toBe(running);
  });

  it('leaves a finished record, whatever its process', () => {
    const done: RunRecord = { ...running, status: 'done' };

    expect(withLiveness({ record: done, isAlive: () => false })).toBe(done);
  });
});
