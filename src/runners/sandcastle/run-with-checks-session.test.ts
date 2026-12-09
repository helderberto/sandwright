import type { TrackPassEnd } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackReview } from './scripted-session.ts';

const run = { task: TASK, checks: [], maxIterations: 5, secrets: [], review: false };

describe('runWithChecks, the agent session', () => {
  it("hands the pass's session to the pass end", async () => {
    const ended = vi.fn<TrackPassEnd>(async () => {});
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true, sessionId: 'abc-123' }],
      checks: [],
    });

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd: ended });

    expect(ended).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'abc-123' }));
  });

  it('leaves it out when the pass has none', async () => {
    const ended = vi.fn<TrackPassEnd>(async () => {});
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true }],
      checks: [],
    });

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd: ended });

    expect(ended.mock.calls[0]?.[0]).not.toHaveProperty('sessionId');
  });
});
