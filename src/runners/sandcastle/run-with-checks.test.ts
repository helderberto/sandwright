import {
  checksPrompt,
  failedChecksPrompt,
  runWithChecks,
  type CheckSession,
  type Pass,
} from './run-with-checks.ts';

const TASK = 'Add a Development section to the README. Print <promise>COMPLETE</promise>.';

// A sandbox that answers each agent pass and each check from a script, in order.
const scriptedSession = ({
  passes,
  checks,
}: {
  passes: readonly Pass[];
  checks: readonly { exitCode: number; output: string }[];
}) => {
  const run = passes.reduce(
    (fn, pass) => fn.mockResolvedValueOnce(pass),
    vi.fn<CheckSession['run']>().mockRejectedValue(new Error('no more passes scripted')),
  );
  const exec = checks.reduce(
    (fn, check) => fn.mockResolvedValueOnce(check),
    vi.fn<CheckSession['exec']>().mockRejectedValue(new Error('no more checks scripted')),
  );
  return { run, exec };
};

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
      run: { task: TASK, checks: ['npm test', 'npm run lint'], maxIterations: 5 },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5 },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5 },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5 },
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
      run: { task: TASK, checks: ['npm run lint', 'npm test'], maxIterations: 5 },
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
      run: { task: TASK, checks: ['npm test'], maxIterations: 5 },
    });

    expect(outcome).toEqual({ commits: 1, completed: false, failedCheck: 'npm test' });
    expect(session.run).toHaveBeenCalledTimes(2);
  });
});

describe('failedChecksPrompt', () => {
  const prompt = (output: string) =>
    failedChecksPrompt({
      task: TASK,
      checks: ['npm test'],
      failure: { command: 'npm test', exitCode: 1, output },
    });

  it('repeats the task, then names the failed command and the end of its output', () => {
    const text = prompt('line 1\nFAIL src/a.test.ts');

    expect(text.startsWith(TASK)).toBe(true);
    expect(text).toContain('`npm test` exited with 1');
    expect(text).toContain('FAIL src/a.test.ts');
    expect(text).toContain("Don't skip, weaken or delete");
  });

  it('asks the agent to rerun the failed check, not every check', () => {
    const text = prompt('FAIL');

    expect(text).toContain('rerun `npm test`');
    expect(text).not.toContain('run every check again');
  });

  it('keeps only the last lines of a long output', () => {
    const output = Array.from({ length: 300 }, (_, i) => `line ${i}`).join('\n');

    const text = prompt(output);

    expect(text).toContain('line 299');
    expect(text).not.toContain('line 0\n');
  });

  it('breaks up placeholders in the output, so they are not filled in', () => {
    expect(prompt('expected {{NAME}}')).toContain('expected { {NAME} }');
  });
});

describe('checksPrompt', () => {
  const text = checksPrompt({ task: TASK, checks: ['npm run lint', 'npm test'] });

  it('names the checks, and says sandwright runs them', () => {
    expect(text).toContain('- `npm run lint`\n- `npm test`');
    expect(text).toContain('sandwright runs these');
  });

  it('asks for targeted checks, not the full set', () => {
    expect(text).toContain("don't run the full set yourself");
    expect(text).toContain('the tests next to the files you touched');
    expect(text).not.toContain('Run them yourself');
  });

  it('asks for foreground commands with output, not silent background waits', () => {
    expect(text).toContain('in the foreground');
    expect(text).toContain('Never wait on a background command without printing progress');
  });
});
