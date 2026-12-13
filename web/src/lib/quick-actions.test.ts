import { makeRun } from '#/test-support';

import { quickActions, recommendedStep, shownOnTab } from './quick-actions';

import type { RunAction } from './types';

const ALL = ['continue', 'retry', 'discard', 'resolve'] as const;

describe('recommendedStep', () => {
  it('continues a blocked run, whatever it asks', () => {
    expect(
      recommendedStep(makeRun({ status: 'blocked', error: 'Someone needs to choose a timeout.' })),
    ).toBe('continue');
  });

  it.each([
    ['Budget exceeded', 'continue'],
    ['Agent idle for 1800 seconds', 'retry'],
    ['Not published: it changes .github/workflows/ci.yml', 'resolve'],
  ] as const)('follows the error explanation for "%s"', (error, step) => {
    expect(recommendedStep(makeRun({ status: 'failed', error }))).toBe(step);
  });

  it('reviews a stop only a person can lift, even when it is blocked', () => {
    const run = makeRun({ status: 'blocked', error: 'Pick one', proposal: 'diff --git a/x b/x' });

    expect(recommendedStep(run)).toBe('resolve');
  });

  it.each([
    ['failed', 'retry'],
    ['blocked', 'continue'],
  ] as const)('falls back to the status of a %s run without an error', (status, step) => {
    expect(recommendedStep(makeRun({ status, error: null }))).toBe(step);
  });
});

describe('shownOnTab', () => {
  const runs = [makeRun({ id: 'a' }), makeRun({ id: 'b' })];
  const hidden = new Set(['a']);

  it('leaves out of Needs attention the runs whose action started', () => {
    expect(shownOnTab({ tab: 'attention', runs, hidden }).map((run) => run.id)).toEqual(['b']);
  });

  it('keeps them on the other tabs', () => {
    expect(shownOnTab({ tab: 'all', runs, hidden })).toEqual(runs);
  });
});

describe('quickActions', () => {
  it('puts the recommended step first, and the other allowed actions in the menu', () => {
    const run = makeRun({ status: 'failed', error: 'Budget exceeded', allowedActions: [...ALL] });

    expect(quickActions(run)).toEqual({
      primary: 'continue',
      more: ['retry', 'resolve', 'discard'],
    });
  });

  it('leaves out what the run does not allow', () => {
    const run = makeRun({
      status: 'failed',
      error: 'Budget exceeded',
      allowedActions: ['retry', 'stop'],
    });

    expect(quickActions(run)).toEqual({ primary: 'retry', more: [] });
  });

  it('has no button when the run allows none of them', () => {
    const run = makeRun({ status: 'failed', error: 'x', allowedActions: ['discard'] });

    expect(quickActions(run)).toEqual({ primary: null, more: ['discard'] });
  });

  describe('a green draft', () => {
    const green = (allowedActions: readonly RunAction[]) =>
      makeRun({
        status: 'incomplete',
        prUrl: 'https://github.com/me/app/pull/9',
        allowedActions,
        triage: {
          attention: true,
          needsYou: { action: 'Review', reason: 'Green draft: review it' },
          earlier: [],
          supersededBy: null,
        },
      });

    it('makes Ready the button, with Close and the other actions in the menu', () => {
      const run = green(['ready', 'close', 'continue', 'discard', 'resolve']);

      expect(quickActions(run)).toEqual({
        primary: 'ready',
        more: ['close', 'continue', 'resolve', 'discard'],
      });
    });

    it('offers neither when the run does not allow them', () => {
      expect(quickActions(green(['continue'])).primary).toBe('continue');
    });
  });
});
