import { guardedChange } from './guarded-change.ts';

const BASE = 'abc1234';

const manifest = (scripts: Readonly<Record<string, string>>) => JSON.stringify({ scripts });

const BASE_SCRIPTS = { test: 'npm run unit', unit: 'vitest run', format: 'prettier --write .' };

// A git that answers diff --name-only and git show, by ref and path.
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
      const answer = (ref === BASE ? base : branch)[path];
      if (answer === undefined) {
        throw new Error(`fatal: path '${path}' does not exist`);
      }
      return answer;
    }
    return changed.join('\n');
  });

const change = (git: ReturnType<typeof fakeGit>) =>
  guardedChange({ git, base: BASE, branch: 'HEAD' });

describe('guardedChange', () => {
  it('reads the diff from the base, and the guarded set from the base too', async () => {
    const git = fakeGit({ changed: ['src/a.ts'], base: { 'package.json': manifest({}) } });

    await change(git);

    expect(git).toHaveBeenCalledWith(expect.arrayContaining([`${BASE}...HEAD`, '--no-renames']));
    expect(git).toHaveBeenCalledWith(['show', `${BASE}:package.json`]);
  });

  it('finds a change to the policy file, which an agent may never edit', async () => {
    await expect(change(fakeGit({ changed: ['.sandwright/policy.json'] }))).resolves.toEqual({
      kind: 'checks',
      file: '.sandwright/policy.json',
    });
  });

  it('finds a change to CI', async () => {
    await expect(change(fakeGit({ changed: ['.github/workflows/ci.yml'] }))).resolves.toEqual({
      kind: 'ci',
      file: '.github/workflows/ci.yml',
    });
  });

  it('finds a change to the changelog', async () => {
    await expect(change(fakeGit({ changed: ['src/a.ts', 'CHANGELOG.md'] }))).resolves.toEqual({
      kind: 'changelog',
      file: 'CHANGELOG.md',
    });
  });

  it('finds a change to a check file', async () => {
    const git = fakeGit({
      changed: ['vitest.config.ts'],
      base: { 'package.json': manifest(BASE_SCRIPTS) },
    });

    await expect(change(git)).resolves.toEqual({ kind: 'checks', file: 'vitest.config.ts' });
  });

  it('finds a change to a script a check runs', async () => {
    const git = fakeGit({
      changed: ['package.json'],
      base: { 'package.json': manifest(BASE_SCRIPTS) },
      branch: { 'package.json': manifest({ ...BASE_SCRIPTS, unit: 'vitest run --bail' }) },
    });

    await expect(change(git)).resolves.toEqual({ kind: 'script', file: 'unit' });
  });

  it('finds a suppressions file that loosens', async () => {
    const git = fakeGit({
      changed: ['eslint-suppressions.json'],
      base: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 1 } } }) },
      branch: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 2 } } }) },
    });

    await expect(change(git)).resolves.toEqual({
      kind: 'suppressions',
      file: 'eslint-suppressions.json',
    });
  });

  it('lets through a suppressions file that only tightens', async () => {
    const git = fakeGit({
      changed: ['eslint-suppressions.json'],
      base: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 2 } } }) },
      branch: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 1 } } }) },
    });

    await expect(change(git)).resolves.toBeNull();
  });

  it('finds nothing when no guarded path changes', async () => {
    await expect(change(fakeGit({ changed: ['src/a.ts', 'README.md'] }))).resolves.toBeNull();
  });
});
