import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitEnv, it } from '#/test-support';
import { testsOnBase } from './tests-on-base.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const write = ({ repo, files }: { repo: string; files: Readonly<Record<string, string>> }) => {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(repo, path, '..'), { recursive: true });
    writeFileSync(join(repo, path), text);
  }
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', 'change']);
};

const ASSERT = "import assert from 'node:assert';\nimport { it } from 'node:test';\n";

// main has one function. The run adds another, a test for it, and a test that asserts nothing.
const repoWithRun = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  write({ repo, files: { 'src/math.mjs': 'export const one = () => 1;\n' } });
  const base = git(repo, ['rev-parse', 'HEAD']).trim();
  write({
    repo,
    files: {
      'src/math.mjs': 'export const one = () => 1;\nexport const add = (a, b) => a + b;\n',
      'src/add.test.mjs': `${ASSERT}import { add } from './math.mjs';\nit('adds', () => assert.equal(add(1, 2), 3));\n`,
      'src/nothing.test.mjs': `${ASSERT}it('runs', () => {});\n`,
      'README.md': 'docs\n',
    },
  });
  return { repo, base };
};

const shell = (cwd: string) => async (command: string) => {
  const result = spawnSync('sh', ['-c', command], { cwd, encoding: 'utf8' });
  return { exitCode: result.status ?? 1, stdout: result.stdout, stderr: result.stderr };
};

describe('testsOnBase', () => {
  it("runs each new test file on the base commit's code", async ({ tempDir }) => {
    const { repo, base } = repoWithRun(tempDir);

    const log = vi.fn<(text: string) => Promise<void>>(async () => {});

    const tests = await testsOnBase({
      exec: shell(repo),
      log,
      run: { base, failFirst: { testFiles: ['**/*.test.*'], testCommand: 'node --test {files}' } },
    });

    expect(tests).toEqual([
      { file: 'src/add.test.mjs', failed: true },
      { file: 'src/nothing.test.mjs', failed: false },
    ]);
    expect(git(repo, ['worktree', 'list']).trim().split('\n')).toHaveLength(1);
    expect(git(repo, ['status', '--porcelain'])).toBe('');
    expect(log.mock.calls.join('')).toContain("node --test 'src/add.test.mjs'");
  });

  it('finds no tests when the run changed none', async ({ tempDir }) => {
    const { repo, base } = repoWithRun(tempDir);

    const tests = await testsOnBase({
      exec: shell(repo),
      log: async () => {},
      run: { base, failFirst: { testFiles: ['test/**'], testCommand: 'node --test {files}' } },
    });

    expect(tests).toEqual([]);
  });

  it("marks a file that can't load on the base apart from one that fails an assertion", async ({
    tempDir,
  }) => {
    const { repo, base } = repoWithRun(tempDir);
    const reports = {
      'src/add.test.mjs': { testResults: [{ assertionResults: [] }] },
      'src/nothing.test.mjs': { testResults: [{ assertionResults: [{ status: 'failed' }] }] },
    };
    const runner = join(tempDir, 'report.mjs');
    const script = `console.log(JSON.stringify(${JSON.stringify(reports)}[process.argv[2]]));`;
    writeFileSync(runner, `${script}process.exit(1);\n`);

    const tests = await testsOnBase({
      exec: shell(repo),
      log: async () => {},
      run: {
        base,
        failFirst: { testFiles: ['**/*.test.*'], testCommand: `node ${runner} {files}` },
      },
    });

    expect(tests).toEqual([
      { file: 'src/add.test.mjs', failed: false, unloadable: true },
      { file: 'src/nothing.test.mjs', failed: true },
    ]);
  });
});
