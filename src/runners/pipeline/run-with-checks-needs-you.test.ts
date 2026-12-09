import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
const tracking = { trackPass, trackReview, trackPassEnd };

describe('runWithChecks, criteria only a person can check', () => {
  it('ends completed, not blocked, and carries the criteria', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true, needsYou: ['Run it on a Mac'] }],
      checks: [{ exitCode: 0, output: 'ok' }],
    });

    const outcome = await runWithChecks({ session, run, ...tracking });

    expect(outcome).toMatchObject({ completed: true, needsYou: ['Run it on a Mac'] });
    expect(outcome.blocked).toBeUndefined();
  });

  it('keeps the criteria across a pass that fixes a failing check', async () => {
    const session = scriptedSession({
      passes: [
        { iterations: 1, commits: 1, completed: true, needsYou: ['Grant the permission'] },
        { iterations: 1, commits: 1, completed: true },
      ],
      checks: [
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    const outcome = await runWithChecks({ session, run, ...tracking });

    expect(outcome).toMatchObject({ completed: true, needsYou: ['Grant the permission'] });
  });

  it('leaves them out when the agent listed none', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true }],
      checks: [{ exitCode: 0, output: 'ok' }],
    });

    expect(await runWithChecks({ session, run, ...tracking })).not.toHaveProperty('needsYou');
  });
});
