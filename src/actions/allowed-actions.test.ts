import { runRecord } from '#/test-support';
import { allowedActions } from './allowed-actions.ts';

const alive = () => true;
const dead = () => false;

describe('allowedActions', () => {
  it.each(['queued', 'running', 'paused'] as const)(
    'lets a live %s run be stopped, alone or with its batch',
    (status) => {
      expect(allowedActions(runRecord({ status }), alive)).toEqual(['stop', 'stopBatch']);
    },
  );

  it.each(['incomplete', 'failed', 'stopped', 'interrupted', 'blocked'] as const)(
    'lets an unfinished %s run be continued, retried, discarded or resolved',
    (status) => {
      expect(allowedActions(runRecord({ status }), alive)).toEqual([
        'continue',
        'retry',
        'discard',
        'resolve',
      ]);
    },
  );

  it('reads a running run whose process is gone as interrupted', () => {
    expect(allowedActions(runRecord({ status: 'running' }), dead)).toEqual([
      'continue',
      'retry',
      'discard',
      'resolve',
    ]);
  });

  it('offers a done run a retry or a discard, with nothing left to continue', () => {
    expect(allowedActions(runRecord({ status: 'done' }), dead)).toEqual(['retry', 'discard']);
  });

  it('offers an approval to an issue run whose review did not pass', () => {
    const record = runRecord({
      status: 'incomplete',
      error: 'Review not passed',
      issue: { number: 41, title: 'Fix login' },
    });

    expect(allowedActions(record, dead)).toEqual([
      'continue',
      'retry',
      'discard',
      'approve',
      'resolve',
    ]);
  });

  it('offers no approval to a brief run, which has nothing to publish to', () => {
    const record = runRecord({ status: 'incomplete', error: 'Review not passed' });

    expect(allowedActions(record, dead)).not.toContain('approve');
  });

  it('offers no retry to a run with a pull request, which a retry would open twice', () => {
    const record = runRecord({ status: 'done', prUrl: 'https://github.com/me/app/pull/9' });

    expect(allowedActions(record, dead)).toEqual(['discard']);
  });

  it('offers no retry to an unfinished run with a pull request', () => {
    const record = runRecord({ status: 'stopped', prUrl: 'https://github.com/me/app/pull/9' });

    expect(allowedActions(record, dead)).toEqual(['continue', 'discard', 'resolve']);
  });

  it('offers a resolved run an unresolve instead of a resolve', () => {
    const record = runRecord({ status: 'failed', resolvedAt: '2026-12-06T09:00:00.000Z' });

    expect(allowedActions(record, dead)).toEqual(['continue', 'retry', 'discard', 'unresolve']);
  });
});
