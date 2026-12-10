import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { SANDBOX, legacyWorktreeOf, worktreeOf, type Job } from '#/shared';
import { gitEnv, it } from '#/test-support';
import { closeWorktree, discardWorktree, openWorktree } from './worktree.ts';

const exec = promisify(execFile);

const repoIn = async (tempDir: string) => {
  const repo = join(tempDir, 'repo');
  await mkdir(repo);
  const git = (...args: string[]) => exec('git', args, { cwd: repo, env: gitEnv() });
  await git('init', '-q', '-b', 'main');
  await git('config', 'user.email', 'a@b.c');
  await git('config', 'user.name', 'n');
  await writeFile(join(repo, 'a.txt'), 'a');
  await writeFile(join(repo, 'dep.txt'), 'dep');
  await git('add', 'a.txt');
  await git('commit', '-q', '-m', 'init');
  const job = {
    repo,
    branch: 'sandwright/w-1',
    logPath: join(tempDir, 'run.log'),
    copyToWorktree: ['dep.txt', 'absent.txt'],
    sandbox: SANDBOX.sandwright,
  } as unknown as Job;
  return { git, job };
};

describe('openWorktree', () => {
  it('checks the job branch out in the folder the rest of sandwright expects', async ({
    tempDir,
  }) => {
    const { job, git } = await repoIn(tempDir);

    const worktree = await openWorktree(job);

    expect(worktree.path.endsWith('/.sandwright/worktrees/sandwright~w-1')).toBe(true);
    expect((await git('rev-parse', '--abbrev-ref', 'sandwright/w-1')).stdout.trim()).toBe(
      'sandwright/w-1',
    );
    expect(worktree.made).toEqual({ worktree: true, branch: true });
  });

  it('reuses a worktree an older version made under .sandcastle/worktrees', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    const old = legacyWorktreeOf(job);
    await git('worktree', 'add', '-b', job.branch, old);

    const worktree = await openWorktree(job);

    expect(worktree.path.endsWith('/.sandcastle/worktrees/sandwright-w-1')).toBe(true);
    expect(worktree.made).toEqual({ worktree: false, branch: false });
    expect(existsSync(worktreeOf(job))).toBe(false);
  });

  it('gives branches that differ only by a slash or a dash their own worktree', async ({
    tempDir,
  }) => {
    const { job } = await repoIn(tempDir);

    const slash = await openWorktree({ ...job, branch: 'a/b' });
    const dash = await openWorktree({ ...job, branch: 'a-b' });

    expect(slash.path).not.toBe(dash.path);
    expect(dash.made.worktree).toBe(true);
  });

  it('refuses a folder that has another branch checked out, naming both', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    await git('worktree', 'add', '-b', 'sandwright/other', worktreeOf(job));

    await expect(openWorktree(job)).rejects.toThrow(/sandwright\/other.*sandwright\/w-1/s);
  });

  it('skips an older folder that holds another branch and opens a new one', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    await git('worktree', 'add', '-b', 'sandwright/w-1', legacyWorktreeOf(job));

    const worktree = await openWorktree({ ...job, branch: 'sandwright-w/1' });

    expect(worktree.path.endsWith('/.sandwright/worktrees/sandwright-w~1')).toBe(true);
    expect(worktree.made.worktree).toBe(true);
  });

  it('copies the files the job names and skips missing ones', async ({ tempDir }) => {
    const { job } = await repoIn(tempDir);

    const { path } = await openWorktree(job);

    expect(existsSync(join(path, 'dep.txt'))).toBe(true);
    expect(existsSync(join(path, 'absent.txt'))).toBe(false);
  });

  it('names the git folders to mount, with a config.worktree to protect', async ({ tempDir }) => {
    const { job } = await repoIn(tempDir);

    const { git } = await openWorktree(job);

    expect(git.readOnly).toHaveLength(1);
    expect(git.protectedPaths.every((path) => existsSync(path))).toBe(true);
  });

  it('adopts an existing branch without making it again', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    await git('branch', 'sandwright/w-1');

    const worktree = await openWorktree(job);

    expect(worktree.made).toEqual({ worktree: true, branch: false });
  });

  it('reuses a worktree that already exists', async ({ tempDir }) => {
    const { job } = await repoIn(tempDir);
    await openWorktree(job);

    const again = await openWorktree(job);

    expect(again.made).toEqual({ worktree: false, branch: false });
  });
});

describe('closeWorktree', () => {
  it('removes a clean worktree and keeps its branch', async ({ tempDir }) => {
    const { job: base, git } = await repoIn(tempDir);
    const job = { ...base, copyToWorktree: [] };
    const { path } = await openWorktree(job);

    await closeWorktree({ job, path });

    expect(existsSync(path)).toBe(false);
    expect((await git('branch', '--list', 'sandwright/w-1')).stdout).toContain('w-1');
  });

  it('keeps a locked worktree and warns in the run log instead of throwing', async ({
    tempDir,
  }) => {
    const { job: base, git } = await repoIn(tempDir);
    const job = { ...base, copyToWorktree: [] };
    const { path } = await openWorktree(job);
    await git('worktree', 'lock', path);

    await expect(closeWorktree({ job, path })).resolves.toBeUndefined();

    expect(existsSync(path)).toBe(true);
    expect(await readFile(job.logPath, 'utf8')).toContain(path);
  });

  it('keeps a worktree with uncommitted changes', async ({ tempDir }) => {
    const { job } = await repoIn(tempDir);
    const { path } = await openWorktree(job);
    await writeFile(join(path, 'a.txt'), 'changed');

    await closeWorktree({ job, path });

    expect(existsSync(path)).toBe(true);
  });
});

describe('discardWorktree', () => {
  it('removes the worktree and the branch this call made', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    const worktree = await openWorktree(job);

    await discardWorktree({ job, worktree });

    expect(existsSync(worktree.path)).toBe(false);
    expect((await git('branch', '--list', 'sandwright/w-1')).stdout).toBe('');
    expect(existsSync(worktreeOf(job))).toBe(false);
  });

  it('leaves a branch that was already there', async ({ tempDir }) => {
    const { job, git } = await repoIn(tempDir);
    await git('branch', 'sandwright/w-1');
    const worktree = await openWorktree(job);

    await discardWorktree({ job, worktree });

    expect((await git('branch', '--list', 'sandwright/w-1')).stdout).toContain('w-1');
  });
});
