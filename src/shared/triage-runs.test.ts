import { runRecord } from '#/test-support';
import { MACHINE_EXHAUSTED } from './stop-kind.ts';
import { triageRuns } from './triage-runs.ts';

const issueRun = (id: string, overrides: Parameters<typeof runRecord>[0] = {}) =>
  runRecord({
    id,
    issue: { number: 650, title: 'Sort' },
    issueUrl: 'https://github.com/me/app/issues/650',
    ...overrides,
  });

describe('triageRuns, a run not published', () => {
  it('needs attention when it is done but held back at publish', () => {
    const held = runRecord({
      id: 'h',
      status: 'done',
      error: 'Not published: it changes .github/workflows/ci.yml: review the branch',
    });

    expect(triageRuns({ runs: [held] }).get('h')?.attention).toBe(true);
  });

  it('does not once resolved', () => {
    const held = runRecord({
      id: 'h',
      status: 'done',
      error: 'Not published: it changes .github/',
      resolvedAt: '2026-12-08T10:00:00.000Z',
    });

    expect(triageRuns({ runs: [held] }).get('h')?.attention).toBe(false);
  });

  it('does not for a done run without a publish error', () => {
    expect(triageRuns({ runs: [runRecord({ id: 'd', status: 'done' })] }).get('d')?.attention).toBe(
      false,
    );
  });
});

describe('triageRuns', () => {
  it('keeps the latest attempt of a task in Needs attention, and counts the earlier ones', () => {
    const runs = [
      issueRun('c', { status: 'failed', queuedAt: '2026-12-07T19:05:00.000Z' }),
      issueRun('b', { status: 'stopped', queuedAt: '2026-12-07T19:00:00.000Z' }),
      issueRun('a', { status: 'incomplete', queuedAt: '2026-12-07T14:55:00.000Z' }),
    ];

    const triage = triageRuns({ runs });

    expect(triage.get('c')).toEqual({
      attention: true,
      needsYou: { action: 'Retry', reason: 'Run failed' },
      earlier: [
        { id: 'b', status: 'stopped', queuedAt: '2026-12-07T19:00:00.000Z' },
        { id: 'a', status: 'incomplete', queuedAt: '2026-12-07T14:55:00.000Z' },
      ],
      supersededBy: null,
    });
    expect(triage.get('b')?.attention).toBe(false);
    expect(triage.get('a')?.attention).toBe(false);
  });

  it('tells tasks apart by repo and by issue or brief', () => {
    const runs = [
      issueRun('a', { status: 'failed' }),
      issueRun('b', { status: 'failed', repo: '/home/me/other' }),
      runRecord({ id: 'c', status: 'failed', brief: '/home/me/app/.sandwright/briefs/a.md' }),
      runRecord({ id: 'd', status: 'failed', brief: '/home/me/app/.sandwright/briefs/b.md' }),
    ];

    const triage = triageRuns({ runs });

    expect(runs.map(({ id }) => triage.get(id)?.attention)).toEqual([true, true, true, true]);
  });

  it('supersedes a run when a later run of its task is done', () => {
    const runs = [
      issueRun('b', {
        status: 'done',
        queuedAt: '2026-12-07T19:00:00.000Z',
        prUrl: 'https://github.com/me/app/pull/7',
      }),
      issueRun('a', { status: 'stopped', queuedAt: '2026-12-07T14:55:00.000Z' }),
    ];

    const triage = triageRuns({ runs });

    expect(triage.get('a')).toEqual({
      attention: false,
      needsYou: null,
      earlier: [],
      supersededBy: { runId: 'b', url: 'https://github.com/me/app/pull/7' },
    });
    expect(triage.get('b')?.supersededBy).toBeNull();
  });

  it('leaves a run alone when only an earlier run of its task is done', () => {
    const runs = [
      issueRun('b', { status: 'failed', queuedAt: '2026-12-07T19:00:00.000Z' }),
      issueRun('a', { status: 'done', queuedAt: '2026-12-07T14:55:00.000Z' }),
    ];

    expect(triageRuns({ runs }).get('b')).toMatchObject({ attention: true, supersededBy: null });
  });

  it('supersedes a run whose issue is closed, when that is known', () => {
    const runs = [issueRun('a', { status: 'failed' })];
    const states = { pulls: {}, closedIssues: ['https://github.com/me/app/issues/650'] };

    const triage = triageRuns({ runs, states });

    expect(triage.get('a')).toEqual({
      attention: false,
      needsYou: null,
      earlier: [],
      supersededBy: { runId: null, url: 'https://github.com/me/app/issues/650' },
    });
  });

  it('supersedes a held run whose issue is closed', () => {
    const held = issueRun('h', { status: 'done', error: 'Not published: it changes .github/' });
    const states = { pulls: {}, closedIssues: ['https://github.com/me/app/issues/650'] };

    expect(triageRuns({ runs: [held], states }).get('h')).toMatchObject({
      attention: false,
      supersededBy: { runId: null },
    });
  });

  it('changes nothing for a run whose issue GitHub does not list as closed', () => {
    const runs = [issueRun('a', { status: 'failed' })];
    const states = { pulls: {}, closedIssues: ['https://github.com/me/other/issues/650'] };

    expect(triageRuns({ runs, states }).get('a')).toMatchObject({
      attention: true,
      supersededBy: null,
    });
  });

  it('leaves Needs attention when its pull request is no longer open', () => {
    const prUrl = 'https://github.com/me/app/pull/9';
    const runs = [issueRun('a', { status: 'failed', prUrl })];

    const triage = triageRuns({ runs, states: { pulls: { [prUrl]: 'closed' }, closedIssues: [] } });

    expect(triage.get('a')).toMatchObject({ attention: false, needsYou: null });
  });

  it('gives a run needing attention its one reason and action', () => {
    const runs = [issueRun('a', { status: 'failed', error: 'Agent was idle for 600 seconds' })];

    expect(triageRuns({ runs }).get('a')).toMatchObject({
      attention: true,
      needsYou: { action: 'Retry', reason: 'The agent went quiet for 10 minutes' },
    });
  });

  it('keeps resolved, live and done runs out of Needs attention', () => {
    const runs = [
      runRecord({ id: 'a', status: 'failed', resolvedAt: '2026-12-07T10:00:00.000Z' }),
      runRecord({ id: 'b', status: 'running', brief: 'b.md' }),
      runRecord({ id: 'c', status: 'done', brief: 'c.md' }),
      runRecord({ id: 'd', status: 'paused', brief: 'd.md' }),
    ];

    const triage = triageRuns({ runs });

    expect(runs.map(({ id }) => triage.get(id)?.attention)).toEqual([false, false, false, false]);
  });

  it('takes a later retry that is still running as the task latest', () => {
    const runs = [
      issueRun('b', { status: 'running', queuedAt: '2026-12-07T19:00:00.000Z' }),
      issueRun('a', { status: 'failed', queuedAt: '2026-12-07T14:55:00.000Z' }),
    ];

    expect(triageRuns({ runs }).get('a')).toMatchObject({ attention: false, supersededBy: null });
  });

  it('never holds a not-started run in Needs attention, nor lets it hide the run before', () => {
    const runs = [
      issueRun('b', { status: 'not-started', queuedAt: '2026-12-07T19:00:00.000Z' }),
      issueRun('a', { status: 'stopped', queuedAt: '2026-12-07T14:55:00.000Z' }),
    ];

    const triage = triageRuns({ runs });

    expect(triage.get('b')?.attention).toBe(false);
    expect(triage.get('a')?.attention).toBe(true);
  });
});

describe('triageRuns, machine stops', () => {
  it('leaves a run stopped by the machine out of Needs attention', () => {
    const down = issueRun('m', {
      status: 'failed',
      error: 'Setup failed (exit 255) without output.',
    });

    expect(triageRuns({ runs: [down] }).get('m')?.attention).toBe(false);
  });

  it('keeps a machine stop in Needs attention once its retries are used up', () => {
    const exhausted = issueRun('m', {
      status: 'failed',
      error: `${MACHINE_EXHAUSTED}Setup failed (exit 255) without output.`,
    });

    expect(triageRuns({ runs: [exhausted] }).get('m')?.attention).toBe(true);
  });

  it('keeps an agent question and a policy stop in Needs attention', () => {
    const asked = issueRun('a', { status: 'blocked', error: 'Needs the staging key' });
    const refused = issueRun('p', {
      status: 'failed',
      error: 'The agent exited 255: refused',
      blockedHosts: ['evil.test'],
    });
    const triage = triageRuns({
      runs: [asked, refused].map((run, i) => ({ ...run, issue: { number: i, title: 't' } })),
    });

    expect(triage.get('a')?.attention).toBe(true);
    expect(triage.get('p')?.attention).toBe(true);
  });
});
