import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
const tracking = { trackPass, trackReview, trackPassEnd };
const done = { iterations: 1, commits: 1, completed: true };
const failed = { exitCode: 1, output: 'FAIL src/a.test.ts' };
const passed = { exitCode: 0, output: 'ok' };

describe('runWithChecks, a check that fails on the base commit too', () => {
  it('ends the run with a machine stop and gives the agent no rework pass', async () => {
    const session = scriptedSession({ passes: [done], checks: [failed], onBase: [true] });

    await expect(runWithChecks({ session, run, ...tracking })).rejects.toThrow(
      'Main is red: npm test',
    );

    expect(session.run).toHaveBeenCalledTimes(1);
    expect(session.failsOnBase).toHaveBeenCalledWith({ command: 'npm test', ...failed });
  });

  it('sends the agent back when the check fails only on the branch', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [failed, passed],
      onBase: [false],
    });

    const outcome = await runWithChecks({ session, run, ...tracking });

    expect(outcome).toEqual({ commits: 2, completed: true });
    expect(session.run).toHaveBeenCalledTimes(2);
  });

  it('does not look at the base commit for a check that passes', async () => {
    const session = scriptedSession({ passes: [done], checks: [passed] });

    await runWithChecks({ session, run, ...tracking });

    expect(session.failsOnBase).not.toHaveBeenCalled();
  });

  it('turns a blocked agent into a machine stop when its check fails on base too', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 0, completed: false, blocked: 'npm test fails on main' }],
      checks: [failed],
      onBase: [true],
    });

    await expect(runWithChecks({ session, run, ...tracking })).rejects.toThrow(
      'Main is red: npm test',
    );
  });

  it('keeps a blocked agent blocked when its check fails only on the branch', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 0, completed: false, blocked: 'Need an API key' }],
      checks: [failed],
      onBase: [false],
    });

    const outcome = await runWithChecks({ session, run, ...tracking });

    expect(outcome).toMatchObject({ completed: false, blocked: 'Need an API key' });
  });

  it('keeps a blocked agent blocked when every check passes', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 0, completed: false, blocked: 'Need an API key' }],
      checks: [passed],
    });

    const outcome = await runWithChecks({ session, run, ...tracking });

    expect(outcome).toMatchObject({ blocked: 'Need an API key' });
    expect(session.failsOnBase).not.toHaveBeenCalled();
  });
});
