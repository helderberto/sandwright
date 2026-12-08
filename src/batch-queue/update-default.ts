import type { Exec } from '#/exec';
import { fetchDefault } from '#/merge';

// Brings the default branch up to date before a batch. It never runs npm ci:
// rebuilding the checkout's node_modules would break a sandwright running from it.
export const updateDefault = async (git: Exec) => {
  const { name, ref } = await fetchDefault(git);
  if ((await git(['branch', '--show-current'])).trim() === name) {
    await git(['merge', '--ff-only', ref]);
  }
};
