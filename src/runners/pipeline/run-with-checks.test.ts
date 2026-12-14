import { checksPrompt } from './checks-prompt.ts';
import { withNoteAsk } from './handoff-prompt.ts';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

describe('runWithChecks', () => {
  it('runs every check once the agent is done, and finishes when they pass', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 2, commits: 3, completed: true }],
      checks: [
        { exitCode: 0, output: 'ok' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: {
        task: TASK,
        checks: ['npm test', 'npm run lint'],
        maxIterations: 5,
        secrets: [],
        review: false,
      },
    });

    expect(outcome).toEqual({ commits: 3, completed: true });
    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([
      'npm test',
      'npm run lint',
    ]);
    expect(session.run).toHaveBeenCalledWith({
      prompt: withNoteAsk({
        prompt: checksPrompt({ task: TASK, checks: ['npm test', 'npm run lint'] }),
        limit: false,
      }),
      maxIterations: 5,
    });
  });

  it('adds up the tokens each pass reported', async () => {
    const session = scriptedSession({
      passes: [
        { iterations: 2, commits: 1, completed: true, usage: { inputTokens: 10, outputTokens: 2 } },
        { iterations: 1, commits: 0, completed: true },
        { iterations: 1, commits: 1, completed: true, usage: { inputTokens: 5, outputTokens: 1 } },
      ],
      checks: [
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 0, output: 'ok' },
      ],
    });

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome.usage).toEqual({ inputTokens: 15, outputTokens: 3 });
  });

  it('runs no checks when the agent never says it is done', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 5, commits: 1, completed: false }],
      checks: [],
    });

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome).toEqual({ commits: 1, completed: false });
    expect(session.exec).not.toHaveBeenCalled();
  });

  it('sends a failed check back to the agent, with the passes it has left', async () => {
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

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome).toEqual({ commits: 2, completed: true });
    expect(session.run).toHaveBeenLastCalledWith({
      prompt: expect.stringContaining('FAIL src/a.test.ts'),
      maxIterations: 3,
    });
  });

  it('stops at the first failing check, without running the rest', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 5, commits: 1, completed: true }],
      checks: [{ exitCode: 2, output: 'lint errors' }],
    });

    await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: {
        task: TASK,
        checks: ['npm run lint', 'npm test'],
        maxIterations: 5,
        secrets: [],
        review: false,
      },
    });

    expect(session.exec).toHaveBeenCalledTimes(1);
  });

  it('ends incomplete, naming the check, when the passes run out with a check failing', async () => {
    const session = scriptedSession({
      passes: [
        { iterations: 3, commits: 1, completed: true },
        { iterations: 2, commits: 0, completed: true },
      ],
      checks: [
        { exitCode: 1, output: 'FAIL' },
        { exitCode: 1, output: 'FAIL' },
      ],
    });

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: 'npm test' });
    expect(session.run).toHaveBeenCalledTimes(2);
  });

  it('ends blocked with the reason, without checks or more passes', async () => {
    const reason = 'npm test fails the same way on main.';
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: false, blocked: reason }],
      checks: [],
    });
    const trackEnd = vi.fn<typeof trackPassEnd>().mockResolvedValue();

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd: trackEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, blocked: reason });
    expect(session.run).toHaveBeenCalledTimes(1);
    expect(session.exec).not.toHaveBeenCalled();
    expect(trackEnd).toHaveBeenCalledWith(expect.objectContaining({ ended: 'blocked' }));
  });

  it('ends capped with the cap, without checks or more passes', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: false, capped: 'agent.maxTurns' }],
      checks: [],
    });
    const trackEnd = vi.fn<typeof trackPassEnd>().mockResolvedValue();

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd: trackEnd,
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, capped: 'agent.maxTurns' });
    expect(session.run).toHaveBeenCalledTimes(1);
    expect(session.exec).not.toHaveBeenCalled();
    expect(trackEnd).toHaveBeenCalledWith(expect.objectContaining({ ended: 'capped' }));
  });
});
