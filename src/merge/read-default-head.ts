import type { Exec } from '#/exec';
import { fetchDefault } from './fetch-default.ts';

// The default branch's commit on origin, fetched on the host.
export const readDefaultHead = async (git: Exec) => {
  const { ref } = await fetchDefault(git);
  return (await git(['rev-parse', ref])).trim();
};
