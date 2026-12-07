import type { PassStart, TrackPass } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPassEnd, trackReview } from './scripted-session.ts';

describe('runWithChecks, tracking passes', () => {
  it('tracks each pass with its reason and the exact prompt the agent got', async () => {
    const tracked = vi.fn<(pass: PassStart) => void>();
    const recording: TrackPass = async (pass, work) => {
      tracked(pass);
      return work();
    };
    const session = scriptedSession({
      passes: [
        { iterations: 2, commits: 1, completed: true },
        { iterations: 1, commits: 1, completed: true },
      ],
      checks: [
        { exitCode: 1, output: 'FAIL src/a.test.ts' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    await runWithChecks({
      session,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
      trackPass: recording,
      trackReview,
      trackPassEnd,
    });

    expect(tracked.mock.calls.map(([pass]) => pass.reason)).toEqual(['first', 'check-failed']);
    expect(tracked.mock.calls.map(([pass]) => pass.prompt)).toEqual(
      session.run.mock.calls.map(([input]) => input.prompt),
    );
  });

  it('tracks a pass around the agent working, not around the checks', async () => {
    const order = vi.fn<(step: string) => void>();
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true }],
      checks: [],
    });
    session.exec.mockImplementationOnce(async () => {
      order('check');
      return { exitCode: 0, output: 'ok' };
    });

    await runWithChecks({
      session,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
      trackReview,
      trackPassEnd,
      trackPass: async (_, work) => {
        order('pass starts');
        const result = await work();
        order('pass ends');
        return result;
      },
    });

    expect(order.mock.calls.flat()).toEqual(['pass starts', 'pass ends', 'check']);
  });
});
