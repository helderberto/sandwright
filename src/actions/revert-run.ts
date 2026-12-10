import type { Exec } from '#/exec';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

interface MergedPull {
  readonly state: string;
  readonly baseRefName: string;
  readonly mergeCommit: { readonly oid: string } | null;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const readPull = async ({ gh, url }: { gh: Exec; url: string }) =>
  JSON.parse(
    await gh(['pr', 'view', url, '--json', 'state,baseRefName,mergeCommit']),
  ) as MergedPull;

// Reverts in a throwaway worktree, so the repo's own checkout is never touched.
const openRevert = async ({
  tools,
  run,
}: {
  tools: { git: Exec; gh: Exec };
  run: { branch: string; dir: string; base: string; commit: string; pr: string; title: string };
}) => {
  const { git, gh } = tools;
  const { branch, dir, base, commit, pr, title } = run;
  const ref = `refs/remotes/origin/${base}`;
  await git(['fetch', 'origin', `+refs/heads/${base}:${ref}`]);
  await git(['worktree', 'add', '-b', branch, dir, ref]);
  try {
    const parents = await git(['-C', dir, 'rev-list', '--parents', '-n', '1', commit]);
    const isMerge = parents.trim().split(/\s+/).length > 2;
    await git(['-C', dir, 'revert', '--no-edit', ...(isMerge ? ['-m', '1'] : []), commit]);
    await git(['-C', dir, 'push', 'origin', branch]);
    const url = await gh([
      'pr',
      'create',
      '--head',
      branch,
      '--base',
      base,
      '--title',
      `Revert: ${title}`,
      '--body',
      `Reverts ${pr}, built by sandwright.\n\nThis undoes its merge commit ${commit}.`,
    ]).catch(async (error: unknown) => {
      await git(['-C', dir, 'push', 'origin', '--delete', branch]).catch(() => '');
      throw error;
    });
    return url.trim();
  } finally {
    await git(['worktree', 'remove', '--force', dir]).catch(() => '');
    await git(['branch', '-D', branch]).catch(() => '');
  }
};

// Opens a pull request that reverts the squash commit a run's merged pull request made.
export const revertRun = async (
  { runId }: { runId: string },
  deps: Pick<ActionDeps, 'readRecord'> & {
    git: (repo: string) => Exec;
    gh: (repo: string) => Exec;
    workDir: string;
  },
): Promise<ActionResult<{ url: string }>> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (record.prUrl === null) {
    return { ok: false, reason: `${runId} has no pull request to revert.` };
  }
  const gh = deps.gh(record.repo);
  try {
    const pull = await readPull({ gh, url: record.prUrl });
    if (pull.state !== 'MERGED' || pull.mergeCommit === null) {
      return { ok: false, reason: `${record.prUrl} is not merged: there is nothing to revert.` };
    }
    const url = await openRevert({
      tools: { git: deps.git(record.repo), gh },
      run: {
        branch: `revert/${runId}`,
        dir: deps.workDir,
        base: pull.baseRefName,
        commit: pull.mergeCommit.oid,
        pr: record.prUrl,
        title:
          record.issue === null ? record.branch : `${record.issue.title} (#${record.issue.number})`,
      },
    });
    return { ok: true, message: `Opened ${url} to revert ${record.prUrl}`, url };
  } catch (error) {
    return { ok: false, reason: `Not reverted: ${message(error)}` };
  }
};
