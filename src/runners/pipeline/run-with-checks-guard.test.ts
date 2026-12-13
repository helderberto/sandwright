import { refusalOf } from '#/guards';
import { GUARD_CHECK } from './checks-prompt.ts';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

describe('runWithChecks, guarding paths', () => {
  const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };
  const done = { iterations: 1, commits: 1, completed: true };
  const ci = { kind: 'ci', file: '.github/workflows/ci.yml' } as const;

  it('refuses a pass that changes a guarded path, with the hook message, before any check', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [{ exitCode: 0, output: 'ok' }],
      guarded: [ci],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 2, completed: true });
    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain('`.github/workflows/ci.yml`');
    expect(prompt).toContain(refusalOf(ci));
    expect(session.exec).toHaveBeenCalledTimes(1);
  });

  it('leaves a pass that touches no guarded path alone', async () => {
    const session = scriptedSession({ passes: [done], checks: [{ exitCode: 0, output: 'ok' }] });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: true });
    expect(session.run).toHaveBeenCalledTimes(1);
  });

  it('ends the run as failed when the agent leaves the change in every pass', async () => {
    const session = scriptedSession({
      passes: [{ ...done, iterations: 5 }],
      checks: [],
      guarded: [ci],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: GUARD_CHECK });
  });

  it('records the refusal as the pass failure', async () => {
    const changed = { kind: 'suppressions', file: 'eslint-suppressions.json' } as const;
    const session = scriptedSession({
      passes: [done, done],
      checks: [{ exitCode: 0, output: 'ok' }],
      guarded: [changed],
    });
    const ended = vi.fn(trackPassEnd);

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd: ended });

    expect(ended.mock.calls[0]?.[0].handoff?.failedCheck).toEqual({
      command: GUARD_CHECK,
      output: `\`eslint-suppressions.json\`: ${refusalOf(changed)}`,
    });
  });
});
