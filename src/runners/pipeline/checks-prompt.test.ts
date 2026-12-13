import { checksPrompt, failedCheckLines, failureOutput } from './checks-prompt.ts';

const TASK = 'Add a Development section to the README. Print <promise>COMPLETE</promise>.';

describe('failedCheckLines', () => {
  const prompt = (output: string) =>
    failedCheckLines({ command: 'npm test', exitCode: 1, output }).join('\n');

  it('names the failed command and the end of its output', () => {
    const text = prompt('line 1\nFAIL src/a.test.ts');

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

  it('says it checks the diff for guarded paths and secrets', () => {
    expect(text).toContain('checks it for guarded paths');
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

  it('says so when the project has no checks, as a reviewed run may', () => {
    expect(checksPrompt({ task: TASK, checks: [] })).toContain('- none: only the secret scan');
  });

  it('says the diff is scanned for secrets, and fakes are built from parts', () => {
    expect(text).toContain("scans your branch's diff for secrets");
    expect(text).toContain('Build a fake secret in tests from parts');
  });

  it('says to list criteria only a person can check in <needs-you>, and still finish', () => {
    expect(text).toContain('## Criteria only a person can check');
    expect(text).toContain('`<needs-you>`');
    expect(text).toContain('then print the completion signal');
  });

  it('says when to print <blocked>, with what it needs, and when not to', () => {
    expect(text).toContain('## If you are blocked');
    expect(text).toContain('print `<blocked>` followed by one or two sentences');
    expect(text).toContain('fails the same way on the default branch');
    expect(text).toContain('Never use it to skip work you can do');
  });
});

describe('failedCheckLines, for a secret', () => {
  const text = failedCheckLines({ command: 'secret scan', file: 'src/a.test.ts', line: 6 }).join(
    '\n',
  );

  it('names the file and line, and asks for a fake built from parts', () => {
    expect(text).toContain('`src/a.test.ts:6` adds what looks like a secret');
    expect(text).toContain(
      "build it from parts, such as `['sk', 'live', 'f'.repeat(24)].join('_')`",
    );
    expect(text).not.toContain('exited with');
  });
});

describe('failedCheckLines, for a guarded path', () => {
  const text = failedCheckLines({
    command: 'guarded paths',
    subject: '`.github/ci.yml`',
    refusal: 'Leave CI as it is.',
  }).join('\n');

  it('names what changed, gives the refusal, and asks for a revert', () => {
    expect(text).toContain('`.github/ci.yml` changed. Leave CI as it is.');
    expect(text).toContain('Revert that change');
    expect(text).not.toContain('exited with');
  });
});

describe('failureOutput', () => {
  it('names what changed and why it is refused', () => {
    expect(failureOutput({ command: 'guarded paths', subject: '`a`', refusal: 'Leave it.' })).toBe(
      '`a`: Leave it.',
    );
  });

  it("keeps the end of a command's output", () => {
    const output = Array.from({ length: 300 }, (_, i) => `line ${i}`).join('\n');

    expect(failureOutput({ command: 'npm test', exitCode: 1, output })).toMatch(/^line 180\n/);
  });

  it('says where a secret was found, never the secret', () => {
    expect(failureOutput({ command: 'secret scan', file: 'src/a.ts', line: 6 })).toBe(
      'src/a.ts:6 adds what looks like a secret',
    );
  });

  it('names the tests that pass without the change', () => {
    expect(
      failureOutput({
        command: 'new tests fail without the change',
        passing: ['a.test.ts'],
        unloadable: [],
      }),
    ).toBe('These tests pass without the change: a.test.ts');
  });

  it("names the tests that can't load on the default branch", () => {
    expect(
      failureOutput({
        command: 'new tests fail without the change',
        passing: [],
        unloadable: ['a.test.ts'],
      }),
    ).toBe("These tests can't load without the change: a.test.ts");
  });

  it('asks for a test that fails on behaviour when the tests only fail to load', () => {
    const lines = failedCheckLines({
      command: 'new tests fail without the change',
      passing: [],
      unloadable: ['a.test.ts', 'b.test.ts'],
    }).join('\n');

    expect(lines).toContain(
      "These tests can't load on the default branch's code: `a.test.ts`, `b.test.ts`.",
    );
    expect(lines).toContain('fails on behaviour');
  });
});
