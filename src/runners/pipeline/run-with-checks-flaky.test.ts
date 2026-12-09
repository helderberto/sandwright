import { FLAKY_HOW } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
const done = { iterations: 1, commits: 1, completed: true };
const failed = { exitCode: 1, output: 'FAIL src/a.test.ts' };
const flaky = { file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone };

describe('runWithChecks, flaky tests', () => {
  it('passes a check that fails on a flaky test, and records the test', async () => {
    const session = scriptedSession({ passes: [done], checks: [failed], flakies: [[flaky]] });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: true, flaky: [flaky] });
    expect(session.run).toHaveBeenCalledTimes(1);
  });

  it('sends the agent back when the failure is the branch, with no flaky record', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [failed, { exitCode: 0, output: 'ok' }],
      flakies: [null],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 2, completed: true });
    expect(session.run).toHaveBeenCalledTimes(2);
  });

  it('keeps a flaky test seen in an earlier pass, once', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [
        failed,
        { exitCode: 1, output: 'lint error' },
        failed,
        { exitCode: 0, output: 'ok' },
      ],
      flakies: [[flaky], null, [flaky]],
    });

    const outcome = await runWithChecks({
      session,
      run: { ...run, checks: ['npm test', 'npm run lint'] },
      trackPass,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toEqual({ commits: 2, completed: true, flaky: [flaky] });
  });

  it('keeps the flaky test when the passes run out on another failure', async () => {
    const session = scriptedSession({
      passes: [done],
      checks: [failed, { exitCode: 1, output: 'lint error' }],
      flakies: [[flaky], null],
    });

    const outcome = await runWithChecks({
      session,
      run: { ...run, maxIterations: 1, checks: ['npm test', 'npm run lint'] },
      trackPass,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toEqual({
      commits: 1,
      completed: false,
      failedCheck: 'npm run lint',
      flaky: [flaky],
    });
  });
});
