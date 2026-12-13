import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHostGit } from '#/exec';
import { gitEnv, it } from '#/test-support';
import { dropHandoffNote } from './drop-handoff-note.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const BRANCH = 'sandwright/note-20261206-0930';
const NOTE = '.sandwright/handoff.md';

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

// A repo on main, and a branch that changed a file and left the note behind.
const repoWithNote = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  writeFileSync(join(repo, 'README.md'), 'start\n');
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', 'start']);
  git(repo, ['checkout', '-q', '-b', BRANCH]);
  writeFileSync(join(repo, 'a.ts'), 'export const a = 1;\n');
  mkdirSync(join(repo, '.sandwright'));
  writeFileSync(join(repo, NOTE), 'for the next agent\n');
  git(repo, ['add', '.']);
  git(repo, ['commit', '-q', '-m', 'feat: a']);
  git(repo, ['checkout', '-q', 'main']);
  return repo;
};

describe('dropHandoffNote', () => {
  beforeEach(() => {
    for (const [key, value] of Object.entries(AUTHOR)) {
      vi.stubEnv(key, value);
    }
  });

  it("drops the note from the branch in its own commit, leaving the repo's checkout alone", async ({
    tempDir,
  }) => {
    const repo = repoWithNote(tempDir);

    await dropHandoffNote({ git: createHostGit(repo), branch: BRANCH, then: 'push it yourself' });

    expect(git(repo, ['log', '-1', '--format=%s', BRANCH])).toBe('chore: drop the handoff note\n');
    expect(git(repo, ['ls-tree', '-r', '--name-only', BRANCH])).toBe('README.md\na.ts\n');
    expect(git(repo, ['rev-parse', '--abbrev-ref', 'HEAD'])).toBe('main\n');
    expect(git(repo, ['status', '--porcelain'])).toBe('');
    expect(git(repo, ['worktree', 'list'])).not.toContain('sandwright-drop');
  });

  it('leaves a branch without the note as it was', async ({ tempDir }) => {
    const repo = repoWithNote(tempDir);
    const clean = createHostGit(repo);
    await dropHandoffNote({ git: clean, branch: BRANCH, then: 'push it yourself' });
    const tip = git(repo, ['rev-parse', BRANCH]);

    await dropHandoffNote({ git: clean, branch: BRANCH, then: 'push it yourself' });

    expect(git(repo, ['rev-parse', BRANCH])).toBe(tip);
  });

  it('holds a branch that moved while the note was dropped, leaving it where it moved to', async ({
    tempDir,
  }) => {
    const repo = repoWithNote(tempDir);
    const host = createHostGit(repo);
    const moved = git(repo, ['rev-parse', 'main']).trim();
    const racing: typeof host = async (args) => {
      const output = await host(args);
      if (args.includes('commit')) {
        git(repo, ['update-ref', `refs/heads/${BRANCH}`, moved]);
      }
      return output;
    };

    await expect(
      dropHandoffNote({ git: racing, branch: BRANCH, then: 'push it yourself' }),
    ).rejects.toThrow(`it carries ${NOTE} and dropping it failed`);
    expect(git(repo, ['rev-parse', BRANCH]).trim()).toBe(moved);
    expect(git(repo, ['worktree', 'list'])).not.toContain('sandwright-drop');
  });
});
