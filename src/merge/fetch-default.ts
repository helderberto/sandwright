import { defaultBranch } from '#/clean';
import type { Exec } from '#/exec';

// Fetches the default branch into its remote-tracking ref, and names both.
export const fetchDefault = async (git: Exec) => {
  // origin/HEAD names it origin/main; the fallback, main.
  const name = (await defaultBranch(git)).name.replace(/^origin\//, '');
  const ref = `refs/remotes/origin/${name}`;
  await git(['fetch', 'origin', `+refs/heads/${name}:${ref}`]);
  return { name, ref };
};
