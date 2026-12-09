import { gitEnv, it } from '#/test-support';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { queuedRecord, writeRunRecord } from '#/run-state';
import { cleanRepo, countLeftoverWorktrees } from './clean-repo.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

const worktree = ({ repo, branch }: { repo: string; branch: string }) => {
  const path = join(repo, '.sandcastle', 'worktrees', branch.replaceAll('/', '-'));
  git(repo, ['worktree', 'add', '-q', '-b', branch, path]);
  return path;
};

// A repo as crashed runs leave it: a clean worktree with ignored files, a dirty one, one with
// unmerged work, one a live run uses, a stray folder, and a merged branch with no worktree.
const leftovers = async (tempDir: string) => {
  const repo = join(tempDir, 'app');
  const runsDir = join(tempDir, 'runs');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  writeFileSync(join(repo, '.gitignore'), 'node_modules/\n');
  git(repo, ['add', '.gitignore']);
  git(repo, ['commit', '-q', '-m', 'first']);
  writeFileSync(join(repo, '.git', 'info', 'exclude'), '.sandcastle/\n');

  const clean = worktree({ repo, branch: 'sandwright/clean-1010' });
  mkdirSync(join(clean, 'node_modules'));
  writeFileSync(join(clean, 'node_modules', 'dep.js'), '');
  const dirty = worktree({ repo, branch: 'sandwright/dirty-1010' });
  writeFileSync(join(dirty, 'wip.txt'), 'unsaved');
  const ahead = worktree({ repo, branch: 'sandwright/ahead-1010' });
  git(ahead, ['commit', '-q', '--allow-empty', '-m', 'work']);
  const live = worktree({ repo, branch: 'sandwright/live-1010' });
  mkdirSync(join(repo, '.sandcastle', 'worktrees', 'stray'));
  git(repo, ['branch', 'sandwright/merged-1010']);

  await writeRunRecord({
    dir: runsDir,
    record: {
      ...queuedRecord({
        job: {
          name: 'live',
          repo,
          branch: 'sandwright/live-1010',
          brief: 'b.md',
          agent: 'claude-code',
          model: 'm',
          sandbox: 'sandwright',
          maxIterations: 1,
          issue: null,
          logPath: join(tempDir, 'live.log'),
          review: false,
          reviewModel: 'm',
        },
        run: {
          batchId: '1010',
          pid: process.pid,
          now: new Date().toISOString(),
          base: null,
          batch: null,
          lineage: null,
          resume: null,
          origin: 'brief',
        },
      }),
      status: 'running',
    },
  });
  return { repo, runsDir, paths: { clean, dirty, ahead, live } };
};

const branches = (repo: string) =>
  git(repo, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/']).trim().split('\n');

const worktreeList = (repo: string) => git(repo, ['worktree', 'list', '--porcelain']);

const args = { branches: true, force: false, yes: false, prefix: 'sandwright/' };

describe('cleanRepo', () => {
  it('only plans without --yes, and changes nothing', async ({ tempDir }) => {
    const { repo, runsDir } = await leftovers(tempDir);
    const before = { worktrees: worktreeList(repo), branches: branches(repo) };

    const { plan, applied, errors } = await cleanRepo({ repo, runsDir, ...args });

    expect(applied).toBe(false);
    expect(errors).toEqual([]);
    expect(plan.removeWorktrees.map(({ worktree: { name } }) => name)).toEqual([
      'sandwright-ahead-1010',
      'sandwright-clean-1010',
    ]);
    expect(plan.keptWorktrees.map(({ worktree: { name }, reason }) => `${name}:${reason}`)).toEqual(
      ['sandwright-dirty-1010:dirty', 'sandwright-live-1010:live', 'stray:unregistered'],
    );
    expect(plan.branches?.delete.map(({ name }) => name)).toEqual([
      'sandwright/clean-1010',
      'sandwright/merged-1010',
    ]);
    expect(plan.branches?.kept.map(({ branch: { name }, reason }) => `${name}:${reason}`)).toEqual([
      'sandwright/ahead-1010:unmerged',
      'sandwright/dirty-1010:checked-out',
      'sandwright/live-1010:live',
    ]);
    expect({ worktrees: worktreeList(repo), branches: branches(repo) }).toEqual(before);
  });

  it('with --yes, removes clean worktrees and deletes merged branches, keeping the rest', async ({
    tempDir,
  }) => {
    const { repo, runsDir, paths } = await leftovers(tempDir);

    const { applied, errors } = await cleanRepo({ repo, runsDir, ...args, yes: true });

    expect(applied).toBe(true);
    expect(errors).toEqual([]);
    expect(existsSync(paths.clean)).toBe(false);
    expect(existsSync(paths.ahead)).toBe(false);
    expect(existsSync(join(paths.dirty, 'wip.txt'))).toBe(true);
    expect(existsSync(paths.live)).toBe(true);
    expect(existsSync(join(repo, '.sandcastle', 'worktrees', 'stray'))).toBe(true);
    expect(branches(repo)).toEqual([
      'main',
      'sandwright/ahead-1010',
      'sandwright/dirty-1010',
      'sandwright/live-1010',
    ]);
  });

  it('with --force too, removes a worktree with uncommitted changes, never a live one', async ({
    tempDir,
  }) => {
    const { repo, runsDir, paths } = await leftovers(tempDir);

    await cleanRepo({ repo, runsDir, ...args, force: true, yes: true });

    expect(existsSync(paths.dirty)).toBe(false);
    expect(existsSync(paths.live)).toBe(true);
    expect(branches(repo)).toContain('sandwright/live-1010');
    expect(branches(repo)).not.toContain('sandwright/dirty-1010');
  });

  it('cleans branches under the configured prefix and under one earlier runs used', async ({
    tempDir,
  }) => {
    const { repo, runsDir } = await leftovers(tempDir);
    git(repo, ['branch', 'ai/merged-1010']);
    git(repo, ['branch', 'bot/merged-1010']);

    const { plan } = await cleanRepo({ repo, runsDir, ...args, prefix: 'ai/' });

    expect(plan.branches?.delete.map(({ name }) => name)).toEqual([
      'ai/merged-1010',
      'sandwright/clean-1010',
      'sandwright/merged-1010',
    ]);
  });

  it('leaves branches alone without --branches', async ({ tempDir }) => {
    const { repo, runsDir } = await leftovers(tempDir);

    const { plan } = await cleanRepo({ repo, runsDir, ...args, branches: false, yes: true });

    expect(plan.branches).toBeNull();
    expect(branches(repo)).toContain('sandwright/merged-1010');
  });

  it('prunes a worktree whose folder was deleted', async ({ tempDir }) => {
    const { repo, runsDir, paths } = await leftovers(tempDir);
    execFileSync('rm', ['-rf', paths.clean]);

    await cleanRepo({ repo, runsDir, ...args, yes: true });

    expect(worktreeList(repo)).not.toContain('sandwright-clean-1010');
  });
});

describe('countLeftoverWorktrees', () => {
  it('counts worktree folders no live run uses', async ({ tempDir }) => {
    const { repo, runsDir } = await leftovers(tempDir);

    await expect(countLeftoverWorktrees({ repo, runsDir })).resolves.toBe(4);
  });
});
