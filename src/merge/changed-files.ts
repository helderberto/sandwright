import type { Exec } from '#/exec';
import { fetchDefault } from './fetch-default.ts';

// The files a branch changed since it left the default branch, fetched on the host first.
export const changedFiles = async ({
  git,
  branch,
}: {
  git: Exec;
  branch: string;
}): Promise<readonly string[]> => {
  const base = await fetchDefault(git);
  const output = await git(['diff', '--name-only', `${base.ref}...${branch}`]);
  return output.split('\n').filter((line) => line.trim() !== '');
};
