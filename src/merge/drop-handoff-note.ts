import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Exec } from '#/exec';
import { HANDOFF_NOTE } from '#/shared';

// Commits the removal on the branch from a throwaway worktree: the repo's checkout and index stay
// as they are. The hooks are skipped, as the project's hooks are not sandwright's to run.
// The ref moves only from the tip the drop started on, so a branch that moved meanwhile fails.
const dropInWorktree = async ({ git, branch }: { git: Exec; branch: string }) => {
  const ref = `refs/heads/${branch}`;
  const tip = (await git(['rev-parse', '--verify', `${ref}^{commit}`])).trim();
  const dir = join(tmpdir(), `sandwright-drop-${randomUUID()}`);
  try {
    await git(['worktree', 'add', '--detach', dir, tip]);
    await git(['-C', dir, 'rm', '-q', '-f', '--', HANDOFF_NOTE]);
    await git(['-C', dir, 'commit', '-q', '--no-verify', '-m', 'chore: drop the handoff note']);
    const commit = (await git(['-C', dir, 'rev-parse', 'HEAD'])).trim();
    await git(['update-ref', ref, commit, tip]);
  } finally {
    await git(['worktree', 'remove', '--force', dir]).catch(() => '');
  }
};

// The run's handoff note is for the next agent pass, never for the pull request. The in-sandbox
// drop can fail or be skipped, so a branch that still carries the note loses it here, in its own
// commit, before it is pushed. Throws when that fails. then: what the person does instead.
export const dropHandoffNote = async ({
  git,
  branch,
  then,
}: {
  git: Exec;
  branch: string;
  then: string;
}) => {
  const carried = await git(['ls-tree', '-r', '--name-only', branch, '--', HANDOFF_NOTE]);
  if (!carried.split('\n').includes(HANDOFF_NOTE)) {
    return;
  }
  try {
    await dropInWorktree({ git, branch });
  } catch (error) {
    throw new Error(
      `it carries ${HANDOFF_NOTE} and dropping it failed: review the branch, then ${then}`,
      { cause: error },
    );
  }
};
