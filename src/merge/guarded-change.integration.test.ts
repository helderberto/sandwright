import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it } from '#/test-support';
import { guardedChange } from './guarded-change.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const write = ({ repo, files }: { repo: string; files: Readonly<Record<string, string>> }) => {
  Object.entries(files).forEach(([path, text]) => {
    mkdirSync(dirname(join(repo, path)), { recursive: true });
    writeFileSync(join(repo, path), text);
  });
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', 'work']);
};

const SUPPRESSIONS = JSON.stringify({ 'a.ts': { 'no-x': { count: 2 } } });

// A repo with a base commit, and the sha of that commit.
const repoAtBase = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  write({ repo, files: { 'src/a.ts': 'a\n', 'eslint-suppressions.json': SUPPRESSIONS } });
  return { repo, base: git(repo, ['rev-parse', 'HEAD']).trim() };
};

describe('guardedChange, in a real repo', () => {
  beforeEach(() => {
    for (const [key, value] of Object.entries(AUTHOR)) {
      vi.stubEnv(key, value);
    }
  });

  it('finds a pass that changes CI', async ({ tempDir }) => {
    const { repo, base } = repoAtBase(tempDir);
    write({ repo, files: { '.github/workflows/ci.yml': 'on: push\n' } });

    await expect(
      guardedChange({ git: createHostGit(repo), base, branch: 'HEAD' }),
    ).resolves.toEqual({
      kind: 'ci',
      file: '.github/workflows/ci.yml',
    });
  });

  it('lets through a suppressions file that only tightens', async ({ tempDir }) => {
    const { repo, base } = repoAtBase(tempDir);
    write({
      repo,
      files: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 1 } } }) },
    });

    await expect(
      guardedChange({ git: createHostGit(repo), base, branch: 'HEAD' }),
    ).resolves.toBeNull();
  });

  it('finds a suppressions file that loosens', async ({ tempDir }) => {
    const { repo, base } = repoAtBase(tempDir);
    write({
      repo,
      files: { 'eslint-suppressions.json': JSON.stringify({ 'a.ts': { 'no-x': { count: 3 } } }) },
    });

    await expect(
      guardedChange({ git: createHostGit(repo), base, branch: 'HEAD' }),
    ).resolves.toEqual({
      kind: 'suppressions',
      file: 'eslint-suppressions.json',
    });
  });

  it('finds nothing in a pass that changes only source', async ({ tempDir }) => {
    const { repo, base } = repoAtBase(tempDir);
    write({ repo, files: { 'src/a.ts': 'b\n' } });

    await expect(
      guardedChange({ git: createHostGit(repo), base, branch: 'HEAD' }),
    ).resolves.toBeNull();
  });
});
