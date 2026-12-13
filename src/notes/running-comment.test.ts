import { runRecord } from '#/test-support';
import { runMarker } from './constants.ts';
import { runningComment } from './running-comment.ts';

const pass = {
  reason: 'first',
  prompt: '',
  startedAt: '2026-12-05T09:30:02.000Z',
  endedAt: null,
  ended: null,
  contextSize: null,
} as const;

const running = runRecord({
  status: 'running',
  issue: { number: 7, title: 'Fix login' },
  phase: 'working',
  currentPass: 1,
  passes: [{ ...pass, number: 1 }],
});

describe('runningComment', () => {
  it('names the run and its branch, behind a marker that finds it again', () => {
    const body = runningComment({ record: running, merged: false });

    expect(body).toContain(runMarker(running.id));
    expect(body).toMatch(
      /Working on this: run `\w{6}`, branch `sandwright\/fix-login-20261205-0930`/,
    );
  });

  it('shows the pass and the phase', () => {
    const body = runningComment({
      record: {
        ...running,
        phase: 'checking',
        phaseDetail: 'npm test, 1 of 2',
        passes: [
          { ...pass, number: 1 },
          { ...pass, number: 2 },
        ],
      },
      merged: false,
    });

    expect(body).toContain('Pass 2 of 10: checking (npm test, 1 of 2).');
  });

  it('links the pull request once it opens', () => {
    const body = runningComment({
      record: { ...running, prUrl: 'https://github.com/o/r/pull/9' },
      merged: false,
    });

    expect(body).toContain('Pull request: https://github.com/o/r/pull/9');
  });

  it('ends with a one-line summary once the run merges', () => {
    const body = runningComment({
      record: { ...running, status: 'done', commits: 3, prUrl: 'https://github.com/o/r/pull/9' },
      merged: true,
    });

    expect(body.trimEnd().split('\n').at(-1)).toBe(
      'Merged: 3 commits over 1 pass, in https://github.com/o/r/pull/9.',
    );
  });

  it('says a run that stopped short, and points to the evidence', () => {
    const body = runningComment({
      record: { ...running, status: 'failed', error: 'boom' },
      merged: false,
    });

    expect(body).toContain('Stopped: failed. The comment below says why.');
  });

  it('says a finished run waits for review when it did not merge', () => {
    const body = runningComment({
      record: { ...running, status: 'done', prUrl: 'https://github.com/o/r/pull/9' },
      merged: false,
    });

    expect(body).toContain('Finished: its pull request waits for review.');
  });

  it('says an interrupted run ended', () => {
    const body = runningComment({ record: { ...running, status: 'interrupted' }, merged: false });

    expect(body.trimEnd().split('\n').at(-1)).toBe('Ended: interrupted.');
  });

  it('says a resolved run was resolved', () => {
    const body = runningComment({
      record: { ...running, status: 'interrupted', resolvedAt: '2026-12-06T12:00:00.000Z' },
      merged: false,
    });

    expect(body.trimEnd().split('\n').at(-1)).toBe('Ended: interrupted. Resolved.');
  });

  it('says a discarded run is gone', () => {
    const body = runningComment({
      record: { ...running, status: 'failed', error: 'boom' },
      merged: false,
      discarded: true,
    });

    expect(body.trimEnd().split('\n').at(-1)).toBe('Discarded: its branch and record are deleted.');
  });
});
