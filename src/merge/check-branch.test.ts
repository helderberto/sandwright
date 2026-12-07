import { checkBranch } from './check-branch.ts';

const BRANCH = 'sandwright/x-20261207-1814';
const THEN = 'push it yourself';

const manifest = (scripts: Readonly<Record<string, string>>, version = '1.0.0') =>
  JSON.stringify({ scripts, dependencies: { a: version } });

const BASE_SCRIPTS = { test: 'npm run unit', unit: 'vitest run', format: 'prettier --write .' };

// A host git that answers git show from the base and the branch's files.
const fakeGit = ({
  changed,
  base = {},
  branch = {},
}: {
  changed: readonly string[];
  base?: Readonly<Record<string, string>>;
  branch?: Readonly<Record<string, string>>;
}) =>
  vi.fn(async (args: readonly string[]) => {
    if (args[0] === 'show') {
      const [ref = '', path = ''] = (args[1] ?? '').split(':');
      const answer = (ref === 'HEAD' ? base : branch)[path];
      if (answer === undefined) {
        throw new Error(`fatal: path '${path}' does not exist`);
      }
      return answer;
    }
    return args.includes('--name-only') ? changed.join('\n') : '';
  });

const check = (git: ReturnType<typeof fakeGit>) =>
  checkBranch({ git, branch: BRANCH, secrets: [], then: THEN });

describe('checkBranch', () => {
  it('holds a branch that changes CI', async () => {
    await expect(check(fakeGit({ changed: ['.github/workflows/ci.yml'] }))).rejects.toThrow(
      `it changes .github/workflows/ci.yml: review the branch, then ${THEN}`,
    );
  });

  it.each(['.sandwright/config.json', 'vitest.config.ts', 'scripts/check/run.sh'])(
    'holds a branch that changes the check file %s',
    async (file) => {
      const git = fakeGit({
        changed: ['src/a.ts', file],
        base: {
          '.sandwright/config.json': JSON.stringify({
            checks: ['npm test'],
            checkGuard: ['scripts/check/**'],
          }),
          'package.json': manifest(BASE_SCRIPTS),
        },
      });

      await expect(check(git)).rejects.toThrow(
        `it changes ${file}, which defines the checks: review the branch, then ${THEN}`,
      );
    },
  );

  it('holds a branch that changes a script a check runs through another script', async () => {
    const git = fakeGit({
      changed: ['package.json'],
      base: { 'package.json': manifest(BASE_SCRIPTS) },
      branch: {
        'package.json': manifest({ ...BASE_SCRIPTS, unit: 'vitest run --passWithNoTests' }),
      },
    });

    await expect(check(git)).rejects.toThrow(
      `it changes the unit script, which a check runs: review the branch, then ${THEN}`,
    );
  });

  it('lets through a branch that only changes dependencies, or a script no check runs', async () => {
    const git = fakeGit({
      changed: ['package.json', 'src/a.test.ts'],
      base: { 'package.json': manifest(BASE_SCRIPTS) },
      branch: {
        'package.json': manifest({ ...BASE_SCRIPTS, format: 'prettier --check .' }, '2.0.0'),
      },
    });

    await expect(check(git)).resolves.toBeUndefined();
  });

  it('lets through a branch with no check changes in a repo without config', async () => {
    await expect(check(fakeGit({ changed: ['src/a.ts'] }))).resolves.toBeUndefined();
  });
});
