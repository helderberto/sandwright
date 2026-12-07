import { checksPrompt, failedChecksPrompt } from './checks-prompt.ts';
import { runWithChecks, type CheckSession, type Pass } from './run-with-checks.ts';

const TASK = 'Add a Development section to the README. Print <promise>COMPLETE</promise>.';

// A sandbox that answers each agent pass and each check from a script, in order.
const scriptedSession = ({
  passes,
  checks,
  diffs = [],
}: {
  passes: readonly Pass[];
  checks: readonly { exitCode: number; output: string }[];
  diffs?: readonly string[];
}) => {
  const run = passes.reduce(
    (fn, pass) => fn.mockResolvedValueOnce(pass),
    vi.fn<CheckSession['run']>().mockRejectedValue(new Error('no more passes scripted')),
  );
  const exec = checks.reduce(
    (fn, check) => fn.mockResolvedValueOnce(check),
    vi.fn<CheckSession['exec']>().mockRejectedValue(new Error('no more checks scripted')),
  );
  const diff = diffs.reduce(
    (fn, text) => fn.mockResolvedValueOnce(text),
    vi.fn<CheckSession['diff']>().mockResolvedValue(''),
  );
  return { run, exec, diff };
};

const TOKEN = ['sk', 'live', 'f'.repeat(24)].join('_');

const addedLine = (text: string) =>
  ['+++ b/src/a.test.ts', '@@ -4,0 +5,2 @@', '+const ok = 1;', `+${text}`].join('\n');

describe('runWithChecks, scanning for secrets', () => {
  const run = { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [] };

  it('fails a diff that adds a token, naming the file and line but not the token', async () => {
    const session = scriptedSession({
      passes: [
        { iterations: 1, commits: 1, completed: true },
        { iterations: 1, commits: 1, completed: true },
      ],
      checks: [{ exitCode: 0, output: 'ok' }],
      diffs: [addedLine(`const key = '${TOKEN}';`)],
    });

    const outcome = await runWithChecks({ session, run });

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

    await expect(runWithChecks({ session, run })).resolves.toEqual({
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
      run: { ...run, secrets: ['plain-value-123'] },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: 'secret scan' });
  });
});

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
      run: { task: TASK, checks: ['npm test', 'npm run lint'], maxIterations: 5, secrets: [] },
    });

    expect(outcome).toEqual({ commits: 3, completed: true });
    expect(session.exec.mock.calls.map(([command]) => command)).toEqual([
      'npm test',
      'npm run lint',
    ]);
    expect(session.run).toHaveBeenCalledWith({
      prompt: checksPrompt({ task: TASK, checks: ['npm test', 'npm run lint'] }),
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [] },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [] },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [] },
    });

    expect(outcome).toEqual({ commits: 2, completed: true });
    expect(session.run).toHaveBeenLastCalledWith({
      prompt: failedChecksPrompt({
        task: TASK,
        checks: ['npm test'],
        failure: { command: 'npm test', exitCode: 1, output: 'FAIL src/a.test.ts' },
      }),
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
      run: { task: TASK, checks: ['npm run lint', 'npm test'], maxIterations: 5, secrets: [] },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5, secrets: [] },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: 'npm test' });
    expect(session.run).toHaveBeenCalledTimes(2);
  });
});
