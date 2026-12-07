import type { RunRecord, RunStatus } from '#/shared';
import { runRecord } from '#/test-support';
import { earlierFrom } from './earlier-from.ts';

const failedCheck = { command: 'npm test', output: 'FAIL src/a.test.ts' };
const handoff = { note: 'Next: the flag.', failedCheck: null };

const ended = (change: Partial<RunRecord>) => earlierFrom(runRecord({ handoff, ...change }));

describe('earlierFrom', () => {
  it('carries the note the run kept', () => {
    expect(ended({ status: 'stopped', error: 'Stopped with Ctrl-C' })).toEqual({
      note: 'Next: the flag.',
      ended: 'stopped',
      failedCheck: null,
      error: null,
    });
  });

  it('carries an empty note from a run that kept none', () => {
    expect(ended({ status: 'stopped', handoff: null })?.note).toBe('');
  });

  it.each<[string, Partial<RunRecord>, string]>([
    ['the budget', { status: 'stopped', error: 'Budget exceeded' }, 'budget'],
    ['a stop', { status: 'stopped', error: 'Stopped with sandwright stop' }, 'stopped'],
    ['idle', { status: 'failed', error: 'Agent idle for 600 seconds' }, 'idle'],
    ['an error', { status: 'failed', error: 'sandbox exited' }, 'failed'],
    ['a restart', { status: 'interrupted' }, 'restart'],
    ['a dead process', { status: 'running' }, 'restart'],
    ['the review', { status: 'incomplete', error: 'Review not passed' }, 'review-not-passed'],
    [
      'a failed check',
      { status: 'incomplete', handoff: { note: '', failedCheck } },
      'check-failed',
    ],
    ['its passes', { status: 'incomplete', error: null }, 'out-of-passes'],
    ['a merge', { status: 'incomplete', error: 'Not merged: conflicts' }, 'done'],
    ['done', { status: 'done' }, 'done'],
    ['a block', { status: 'blocked', error: 'Needs a token.' }, 'blocked'],
  ])('says the run ended by %s', (_, change, reason) => {
    expect(ended(change)?.ended).toBe(reason);
  });

  it("carries a failed check's output", () => {
    expect(
      ended({ status: 'incomplete', handoff: { note: '', failedCheck } })?.failedCheck,
    ).toEqual(failedCheck);
  });

  it('carries the error of a failed run only', () => {
    expect(ended({ status: 'failed', error: 'sandbox exited' })?.error).toBe('sandbox exited');
    expect(ended({ status: 'stopped', error: 'Budget exceeded' })?.error).toBeNull();
  });

  it('carries what a blocked run said it needs', () => {
    expect(ended({ status: 'blocked', error: 'Needs a token.' })?.error).toBe('Needs a token.');
  });

  it('carries nothing without a record', () => {
    expect(earlierFrom(null)).toBeUndefined();
  });

  it('reads every status', () => {
    const statuses: readonly RunStatus[] = ['queued', 'paused'];
    statuses.forEach((status) => expect(ended({ status })?.ended).toBe('restart'));
  });
});
