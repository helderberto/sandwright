import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

describe('runWithChecks turns', () => {
  it('runs all the checks of a pass inside one turn, and each later pass takes a new turn', async () => {
    const events = vi.fn();
    const session = scriptedSession({
      passes: [
        { iterations: 1, commits: 1, completed: true },
        { iterations: 1, commits: 1, completed: true },
      ],
      checks: [
        { exitCode: 0, output: 'ok' },
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 0, output: 'ok' },
        { exitCode: 0, output: 'ok' },
      ],
    });
    const { exec } = session;

    await runWithChecks({
      session: {
        ...session,
        turn: async (work) => {
          events('turn start');
          const result = await work();
          events('turn end');
          return result;
        },
        exec: async (command) => {
          events(command);
          return exec(command);
        },
      },
      trackPass,
      trackReview,
      trackPassEnd,
      run: { task: TASK, checks: ['lint', 'test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(events.mock.calls.flat()).toEqual([
      'turn start',
      'lint',
      'test',
      'turn end',
      'turn start',
      'lint',
      'test',
      'turn end',
    ]);
  });
});
