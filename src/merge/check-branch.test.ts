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

  it('holds a branch that changes the changelog', async () => {
    await expect(check(fakeGit({ changed: ['CHANGELOG.md'] }))).rejects.toThrow(
      `it changes CHANGELOG.md: review the branch, then ${THEN}`,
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

  describe('eslint-suppressions.json', () => {
    const OLD = JSON.stringify({
      'a.ts': { 'no-x': { count: 2 } },
      'b.ts': { 'no-y': { count: 1 } },
    });
    const held = (file: string) =>
      `it changes ${file}, which defines the checks: review the branch, then ${THEN}`;

    const changing = ({
      after,
      file = 'eslint-suppressions.json',
    }: {
      after?: string;
      file?: string;
    }) =>
      fakeGit({
        changed: ['src/a.ts', file],
        base: { [file]: OLD },
        branch: after === undefined ? {} : { [file]: after },
      });

    it.each([
      ['removes an entry', { 'a.ts': { 'no-x': { count: 2 } } }],
      ['lowers a count', { 'a.ts': { 'no-x': { count: 1 } }, 'b.ts': { 'no-y': { count: 1 } } }],
      ['removes every entry', {}],
    ])('lets through a branch that %s', async (_, after) => {
      await expect(check(changing({ after: JSON.stringify(after) }))).resolves.toBeUndefined();
    });

    it('lets through a tightening change to one in a subfolder', async () => {
      const git = changing({ file: 'web/eslint-suppressions.json', after: '{}' });

      await expect(check(git)).resolves.toBeUndefined();
    });

    it.each([
      [
        'adds an entry',
        {
          'a.ts': { 'no-x': { count: 2 } },
          'b.ts': { 'no-y': { count: 1 } },
          'c.ts': { 'no-z': { count: 1 } },
        },
      ],
      ['raises a count', { 'a.ts': { 'no-x': { count: 3 } }, 'b.ts': { 'no-y': { count: 1 } } }],
      ['renames a rule', { 'a.ts': { 'no-w': { count: 2 } }, 'b.ts': { 'no-y': { count: 1 } } }],
    ])('holds a branch that %s', async (_, after) => {
      await expect(check(changing({ after: JSON.stringify(after) }))).rejects.toThrow(
        held('eslint-suppressions.json'),
      );
    });

    it('holds a branch that leaves it as invalid JSON', async () => {
      await expect(check(changing({ after: '{"a.ts": ' }))).rejects.toThrow(
        held('eslint-suppressions.json'),
      );
    });

    it('holds a branch that deletes the file', async () => {
      await expect(check(changing({}))).rejects.toThrow(held('eslint-suppressions.json'));
    });

    it('holds a branch that adds the file where the base has none', async () => {
      const git = fakeGit({
        changed: ['eslint-suppressions.json'],
        branch: { 'eslint-suppressions.json': '{}' },
      });

      await expect(check(git)).rejects.toThrow(held('eslint-suppressions.json'));
    });

    it('looks for changes without following renames, so a moved file shows up', async () => {
      const git = fakeGit({ changed: [] });

      await check(git);

      expect(git).toHaveBeenCalledWith(expect.arrayContaining(['--name-only', '--no-renames']));
    });
  });
});
