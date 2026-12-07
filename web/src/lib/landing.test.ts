import { makeRun } from '@/test-support/make-run';

import { landingLabel, landingState, waitingToLand } from './landing';

const url = 'https://github.com/me/my-app/pull/84';
const issue = { number: 25, title: 'Sort' };
const merging = { position: 1, size: 2, merge: true, budgetEndsAt: null, budget: null };
const drafting = { ...merging, merge: false };

describe('landingState', () => {
  it('waits for the batch while another of its runs is still going', () => {
    const run = makeRun({ issue, batch: drafting });
    const other = makeRun({ id: 'run-2', status: 'running' });

    expect(landingState({ run, batchRuns: [run, other] })).toEqual({ kind: 'waiting' });
  });

  it('has nothing to land once the batch ended without a pull request', () => {
    const run = makeRun({ issue, batch: merging });

    expect(landingState({ run, batchRuns: [run] })).toBeNull();
  });

  it('never waits for a brief run its batch does not merge', () => {
    const run = makeRun({ batch: drafting });
    const other = makeRun({ id: 'run-2', status: 'running' });

    expect(landingState({ run, batchRuns: [run, other] })).toBeNull();
  });

  it('waits for a brief run its batch merges', () => {
    const run = makeRun({ batch: merging });
    const other = makeRun({ id: 'run-2', status: 'queued' });

    expect(landingState({ run, batchRuns: [run, other] })).toEqual({ kind: 'waiting' });
  });

  it('does not wait for a run that is not done', () => {
    const run = makeRun({ issue, batch: merging, status: 'failed' });
    const other = makeRun({ id: 'run-2', status: 'running' });

    expect(landingState({ run, batchRuns: [run, other] })).toBeNull();
  });

  it('has an open pull request when its batch does not merge', () => {
    const run = makeRun({ issue, batch: drafting, prUrl: url });

    expect(landingState({ run, batchRuns: [run] })).toEqual({ kind: 'open', number: 84, url });
  });

  it('has a merged pull request when its batch merges', () => {
    const run = makeRun({ issue, batch: merging, prUrl: url });

    expect(landingState({ run, batchRuns: [run] })).toEqual({ kind: 'merged', number: 84, url });
  });

  it('has a pull request not merged, with the reason, when the merge failed', () => {
    const run = makeRun({
      issue,
      batch: merging,
      prUrl: url,
      status: 'incomplete',
      error: 'Not merged: it conflicts in src/a.ts',
    });

    expect(landingState({ run, batchRuns: [run] })).toEqual({
      kind: 'notMerged',
      number: 84,
      url,
      reason: 'it conflicts in src/a.ts',
    });
  });

  it('reads no number from a url without one', () => {
    const run = makeRun({ issue, prUrl: 'https://example.com/x' });

    expect(landingState({ run, batchRuns: [run] })).toMatchObject({ kind: 'open', number: null });
  });
});

describe('landingLabel', () => {
  it('names each state, with the pull request number', () => {
    expect(landingLabel({ kind: 'waiting' })).toBe('Lands when the batch ends');
    expect(landingLabel({ kind: 'open', number: 84, url })).toBe('#84 open');
    expect(landingLabel({ kind: 'merged', number: 84, url })).toBe('#84 merged');
    expect(landingLabel({ kind: 'notMerged', number: 84, url, reason: 'x' })).toBe(
      '#84 not merged',
    );
    expect(landingLabel({ kind: 'open', number: null, url })).toBe('PR open');
  });
});

describe('waitingToLand', () => {
  it('counts the runs of a batch that wait to land', () => {
    const waiting = makeRun({ issue, batch: merging });
    const published = makeRun({ id: 'run-2', issue, batch: merging, prUrl: url });
    const running = makeRun({ id: 'run-3', status: 'running' });

    expect(waitingToLand([waiting, published, running])).toBe(1);
  });
});
