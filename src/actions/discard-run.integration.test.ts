import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { createActionDeps } from './create-action-deps.ts';
import { discardRun } from './discard-run.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: { ...process.env, ...AUTHOR } });

const branch = 'sandwright/fix-login-20261205-0930';

// A repo with a stopped run's unmerged branch, its leftover worktree, and its record.
const stoppedRun = async (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);
  const worktree = join(repo, '.sandcastle', 'worktrees', branch.replaceAll('/', '-'));
  git(repo, ['worktree', 'add', '-q', '-b', branch, worktree]);
  git(worktree, ['commit', '-q', '--allow-empty', '-m', 'Add login']);
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    controlDir: join(tempDir, 'control'),
    logsDir: join(tempDir, 'logs'),
  };
  const record = runRecord({ repo, branch, status: 'stopped' });
  await writeRunRecord({ dir: dirs.runsDir, record });
  return { repo, worktree, record, deps: createActionDeps(dirs) };
};

const branches = (repo: string) =>
  git(repo, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/']).trim().split('\n');

describe('discardRun, in a real repo', () => {
  it('previews the unmerged commits without --yes, changing nothing', async ({ tempDir }) => {
    const { repo, worktree, record, deps } = await stoppedRun(tempDir);

    const result = await discardRun({ runId: record.id }, deps);

    expect(result).toMatchObject({
      ok: true,
      applied: false,
      commits: [expect.stringMatching(/^[0-9a-f]+ Add login$/)],
    });
    expect(branches(repo)).toContain(branch);
    expect(existsSync(worktree)).toBe(true);
    expect(await deps.readRecord(record.id)).not.toBeNull();
  });

  it('with confirm, removes the clean worktree, the unmerged branch and the record', async ({
    tempDir,
  }) => {
    const { repo, worktree, record, deps } = await stoppedRun(tempDir);

    const result = await discardRun({ runId: record.id, confirm: true }, deps);

    expect(result).toMatchObject({ ok: true, applied: true });
    expect(branches(repo)).toEqual(['main']);
    expect(existsSync(worktree)).toBe(false);
    expect(await deps.readRecord(record.id)).toBeNull();
  });

  it('keeps everything when the worktree has uncommitted changes', async ({ tempDir }) => {
    const { repo, worktree, record, deps } = await stoppedRun(tempDir);
    writeFileSync(join(worktree, 'wip.txt'), 'unsaved');

    const result = await discardRun({ runId: record.id, confirm: true }, deps);

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('uncommitted') });
    expect(branches(repo)).toContain(branch);
    expect(existsSync(join(worktree, 'wip.txt'))).toBe(true);
  });
});
