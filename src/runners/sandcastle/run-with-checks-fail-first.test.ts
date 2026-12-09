import { FAIL_FIRST_CHECK } from './checks-prompt.ts';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const run = {
  task: TASK,
  checks: ['npm test'],
  maxIterations: 5,
  secrets: [],
  review: false,
  failFirst: true,
};
const ok = { exitCode: 0, output: 'ok' };
const done = { iterations: 1, commits: 1, completed: true };

describe('runWithChecks, the fail-first step', () => {
  it('passes when a new test fails on the default branch, and records how many did', async () => {
    const session = scriptedSession({
      passes: [done],
      checks: [ok],
      failFirsts: [
        [
          { file: 'src/sort.test.ts', failed: true },
          { file: 'src/a.test.ts', failed: false },
        ],
      ],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: true, failFirst: { failed: 1, total: 2 } });
  });

  it('sends the run back, naming the files, when every new test passes without the change', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      failFirsts: [
        [
          { file: 'src/a.test.ts', failed: false },
          { file: 'src/b.test.ts', failed: false },
        ],
        [{ file: 'src/a.test.ts', failed: true }],
      ],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 2, completed: true, failFirst: { failed: 1, total: 1 } });
    expect(session.run.mock.calls[1]?.[0]).toMatchObject({ maxIterations: 4 });
    expect(session.run.mock.calls[1]?.[0].prompt).toContain(
      'These tests pass without your change: `src/a.test.ts`, `src/b.test.ts`. Add or fix a test that fails without it.',
    );
  });

  it('sends the run back when its tests only fail to load on the default branch', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      failFirsts: [
        [{ file: 'src/a.test.ts', failed: false, unloadable: true }],
        [{ file: 'src/a.test.ts', failed: true }],
      ],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toMatchObject({ completed: true, failFirst: { failed: 1, total: 1 } });
    expect(session.run.mock.calls[1]?.[0].prompt).toContain(
      "These tests can't load on the default branch's code: `src/a.test.ts`.",
    );
  });

  it('ends incomplete, naming the step, when the passes run out', async () => {
    const session = scriptedSession({
      passes: [{ ...done, iterations: 5 }],
      checks: [ok],
      failFirsts: [[{ file: 'src/a.test.ts', failed: false }]],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({
      commits: 1,
      completed: false,
      failedCheck: FAIL_FIRST_CHECK,
      failFirst: { failed: 0, total: 1 },
    });
  });

  it('skips the step for a run that adds no tests', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok], failFirsts: [[]] });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: true });
  });

  it('skips the step when it is off', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    const outcome = await runWithChecks({
      session,
      run: { ...run, failFirst: false },
      trackPass,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toEqual({ commits: 1, completed: true });
    expect(session.failFirst).not.toHaveBeenCalled();
  });

  it('skips the step while a check fails', async () => {
    const session = scriptedSession({
      passes: [{ ...done, iterations: 5 }],
      checks: [{ exitCode: 1, output: 'FAIL' }],
    });

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(session.failFirst).not.toHaveBeenCalled();
  });
});
