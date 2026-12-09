import type { Exec } from '#/exec';
import { isSandwrightBranch } from '#/shared';
import { checkBranch } from './check-branch.ts';

const THEN = 'merge it yourself';

const currentBranch = async (git: Exec) => {
  try {
    return (await git(['symbolic-ref', '--quiet', '--short', 'HEAD'])).trim();
  } catch {
    throw new Error(`the repo has no branch checked out: ${THEN}`);
  }
};

// Merges a finished brief run into the branch the repo has checked out, on this machine only,
// like Sandcastle's merge-to-head. A conflict is aborted, so the repo is left as it was.
export const mergeIntoHead = async ({
  git,
  run,
}: {
  git: Exec;
  // prefixes: where sandwright's branches start, as prefixesOf lists them.
  run: { branch: string; secrets: readonly string[]; prefixes: readonly string[] };
}) => {
  const target = await currentBranch(git);
  if (run.prefixes.some((prefix) => isSandwrightBranch({ branch: target, prefix }))) {
    throw new Error(`the repo has ${target} checked out: switch to your branch, then ${THEN}`);
  }
  await checkBranch({ git, branch: run.branch, secrets: run.secrets, then: THEN });
  try {
    await git([
      'merge',
      '--no-ff',
      '--no-edit',
      '-m',
      `Merge ${run.branch} (sandwright)`,
      run.branch,
    ]);
  } catch (error) {
    await git(['merge', '--abort']).catch(() => '');
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`it doesn't merge cleanly into ${target}: ${reason}`, { cause: error });
  }
  return `merged into ${target}`;
};
