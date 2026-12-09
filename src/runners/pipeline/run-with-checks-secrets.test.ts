import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const TOKEN = ['sk', 'live', 'f'.repeat(24)].join('_');

const addedLine = (text: string) =>
  ['+++ b/src/a.test.ts', '@@ -4,0 +5,2 @@', '+const ok = 1;', `+${text}`].join('\n');

describe('runWithChecks, scanning for secrets', () => {
  const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [], review: false };

  it('fails a diff that adds a token, naming the file and line but not the token', async () => {
    const session = scriptedSession({
      passes: [
        { iterations: 1, commits: 1, completed: true },
        { iterations: 1, commits: 1, completed: true },
      ],
      checks: [{ exitCode: 0, output: 'ok' }],
      diffs: [addedLine(`const key = '${TOKEN}';`)],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 2, completed: true });
    expect(session.exec).toHaveBeenCalledTimes(1);
    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain('src/a.test.ts:6');
    expect(prompt).toContain("['sk', 'live', 'f'.repeat(24)].join('_')");
    expect(prompt).not.toContain(TOKEN);
  });

  it('passes a diff that adds a fake secret joined from parts', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 1, commits: 1, completed: true }],
      checks: [{ exitCode: 0, output: 'ok' }],
      diffs: [addedLine("const key = ['sk', 'live', 'f'.repeat(24)].join('_');")],
    });

    await expect(
      runWithChecks({ session, run, trackPass, trackReview, trackPassEnd }),
    ).resolves.toEqual({
      commits: 1,
      completed: true,
    });
  });

  it('scans for a secret it was given', async () => {
    const session = scriptedSession({
      passes: [{ iterations: 5, commits: 1, completed: true }],
      checks: [],
      diffs: [addedLine('x = plain-value-123')],
    });

    const outcome = await runWithChecks({
      session,
      trackPass,
      trackReview,
      trackPassEnd,
      run: { ...run, secrets: ['plain-value-123'] },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: 'secret scan' });
  });
});
