import { runRecord } from '#/test-support';
import { needsYou } from './needs-you.ts';
import { isPlanWait, PLAN_WAIT } from './plan-wait.ts';

describe('isPlanWait', () => {
  it('holds for a blocked run whose error is a plan', () => {
    expect(isPlanWait(runRecord({ status: 'blocked', error: `${PLAN_WAIT}1. Do it` }))).toBe(true);
  });

  it('does not hold for a blocked question, or a plan text on a run that ended otherwise', () => {
    expect(isPlanWait(runRecord({ status: 'blocked', error: 'Which API?' }))).toBe(false);
    expect(isPlanWait(runRecord({ status: 'failed', error: `${PLAN_WAIT}1. Do it` }))).toBe(false);
  });
});

describe('needsYou for a run waiting on its plan', () => {
  it('names the plan as the reason, whatever the plan says', () => {
    const run = runRecord({ status: 'blocked', error: `${PLAN_WAIT}touch .github/ci.yml` });

    expect(needsYou({ run })).toEqual({
      action: 'Review',
      reason: 'Plan waiting for your approval',
    });
  });
});
