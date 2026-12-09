import { FLAKY_HOW } from '#/shared';
import { flakyTests } from './flaky-check.ts';

const failFirst = { testFiles: ['src/**/*.test.ts'], testCommand: 'npm run test -- {files}' };

const failure = (output: string, command = 'npm run test') => ({ command, exitCode: 1, output });

// Answers git and the test command from a script: files git lists, files the branch changed,
// and the exit code of each test file run on the branch and in the base worktree.
const shell = ({
  tracked = ['src/a.test.ts', 'src/b.test.ts'],
  changed = [],
  alone = {},
  onBase = {},
}: {
  tracked?: readonly string[];
  changed?: readonly string[];
  alone?: Readonly<Record<string, number>>;
  onBase?: Readonly<Record<string, number>>;
}) =>
  vi.fn(async (command: string) => {
    const ok = (stdout = '') => ({ exitCode: 0, stdout, stderr: '' });
    if (command.startsWith('git ls-files')) {
      return ok(tracked.map((file) => `${file}\0`).join(''));
    }
    if (command.startsWith('git diff')) {
      return ok(changed.map((file) => `${file}\0`).join(''));
    }
    if (command === 'mktemp -d') {
      return ok('/tmp/base\n');
    }
    const run = /npm run test -- '(.+)'/.exec(command);
    if (run?.[1] !== undefined) {
      const results = command.startsWith('cd ') ? onBase : alone;
      return { exitCode: results[run[1]] ?? 0, stdout: '', stderr: '' };
    }
    return ok();
  });

const input = (
  exec: ReturnType<typeof shell>,
  fail = failure('FAIL src/a.test.ts > times out'),
) => ({
  exec,
  log: async () => {},
  run: { base: 'abc123', failFirst },
  failure: fail,
});

describe('flakyTests', () => {
  it('calls a failing file flaky when it passes alone', async () => {
    const found = await flakyTests(input(shell({})));

    expect(found).toEqual([{ file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone }]);
  });

  it('calls it flaky when it fails alone and on the base commit too', async () => {
    const exec = shell({ alone: { 'src/a.test.ts': 1 }, onBase: { 'src/a.test.ts': 1 } });

    await expect(flakyTests(input(exec))).resolves.toEqual([
      { file: 'src/a.test.ts', how: FLAKY_HOW.failedOnBase },
    ]);
  });

  it('blames the branch when it fails alone but passes on the base commit', async () => {
    const exec = shell({ alone: { 'src/a.test.ts': 1 } });

    await expect(flakyTests(input(exec))).resolves.toBeNull();
  });

  it('never forgives a file the branch changed, and does not rerun it', async () => {
    const exec = shell({ changed: ['src/a.test.ts'] });

    await expect(flakyTests(input(exec))).resolves.toBeNull();
    expect(exec).not.toHaveBeenCalledWith(expect.stringContaining("test -- 'src/a.test.ts'"));
  });

  it('forgives nothing when one of several failing files is the branch', async () => {
    const exec = shell({ changed: ['src/b.test.ts'] });
    const output = 'FAIL src/a.test.ts\nFAIL src/b.test.ts';

    await expect(flakyTests(input(exec, failure(output)))).resolves.toBeNull();
  });

  it('reruns each failing file once, alone', async () => {
    const exec = shell({});
    const output = 'FAIL src/a.test.ts\nFAIL src/b.test.ts';

    await flakyTests(input(exec, failure(output)));

    const reruns = exec.mock.calls.filter(([command]) => command.startsWith('npm run test'));
    expect(reruns).toEqual([
      ["npm run test -- 'src/a.test.ts'"],
      ["npm run test -- 'src/b.test.ts'"],
    ]);
  });

  it('skips a failure that names no test file', async () => {
    await expect(flakyTests(input(shell({}), failure('error TS2322')))).resolves.toBeNull();
  });

  it('skips a check that does not run the tests', async () => {
    const typecheck = failure('src/a.test.ts(3,1): error TS2322', 'npm run typecheck');

    await expect(flakyTests(input(shell({}), typecheck))).resolves.toBeNull();
  });

  it('skips a failure in more than 5 files', async () => {
    const tracked = ['a', 'b', 'c', 'd', 'e', 'f'].map((name) => `src/${name}.test.ts`);

    const found = await flakyTests(input(shell({ tracked }), failure(tracked.join('\n'))));

    expect(found).toBeNull();
  });
});
