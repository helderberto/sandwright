import { runRecord } from '#/test-support';
import { needsYou } from './needs-you.ts';

const stopped = (overrides: Parameters<typeof runRecord>[0]) =>
  runRecord({ status: 'failed', ...overrides });

describe('needsYou, one reason and one action a state', () => {
  it.each([
    ['a failed run with no error', { status: 'failed' }, 'Retry', 'Run failed'],
    ['an incomplete run', { status: 'incomplete' }, 'Continue', 'Run incomplete'],
    ['an interrupted run', { status: 'interrupted' }, 'Continue', 'Run interrupted'],
    [
      'a run you stopped',
      { status: 'stopped', error: 'Stopped with SIGINT' },
      'Continue',
      'You stopped it',
    ],
    [
      'a run the agent blocked on a question',
      { status: 'blocked', error: 'Which API do you want?' },
      'Continue',
      'Which API do you want?',
    ],
    [
      'a run that went quiet',
      { status: 'failed', error: 'Agent was idle for 600 seconds' },
      'Retry',
      'The agent went quiet for 10 minutes',
    ],
    [
      'a run held for a guarded path',
      { status: 'failed', error: 'it proposes a change to a guarded path' },
      'Review',
      'Held for your review',
    ],
    [
      'a done run held at publish',
      { status: 'done', error: 'Not published: it changes .github/ci.yml: review the branch' },
      'Review',
      'Held for your review',
    ],
    [
      'a run refused a network host',
      { status: 'blocked', error: 'refused', blockedHosts: ['example.com'] },
      'Review',
      'refused',
    ],
  ] as const)('maps %s', (_name, overrides, action, reason) => {
    expect(needsYou({ run: runRecord(overrides) })).toEqual({ action, reason });
  });

  it('is null for a run that did not stop short', () => {
    expect(needsYou({ run: runRecord({ status: 'done' }) })).toBeNull();
    expect(needsYou({ run: runRecord({ status: 'running' }) })).toBeNull();
  });

  it('is null once resolved', () => {
    const run = stopped({ resolvedAt: '2026-12-08T10:00:00.000Z' });

    expect(needsYou({ run })).toBeNull();
  });

  it('is null for a stop the machine retries itself', () => {
    expect(needsYou({ run: stopped({ error: 'ssh exited 255' }) })).toBeNull();
  });
});

describe('needsYou, with the issue and pull request state', () => {
  it('is null when its issue is closed', () => {
    expect(needsYou({ run: stopped({}), links: { issueClosed: true } })).toBeNull();
  });

  it.each(['merged', 'closed'] as const)('is null when its pull request is %s', (pull) => {
    const run = stopped({ prUrl: 'https://github.com/me/app/pull/9' });

    expect(needsYou({ run, links: { pull } })).toBeNull();
  });

  it('still needs you while its pull request is open', () => {
    const run = stopped({ prUrl: 'https://github.com/me/app/pull/9' });

    expect(needsYou({ run, links: { pull: 'open' } })).toEqual({
      action: 'Retry',
      reason: 'Run failed',
    });
  });
});
