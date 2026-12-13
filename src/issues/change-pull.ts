import type { Exec } from '#/exec';

interface PullTarget {
  readonly gh: Exec;
  readonly url: string;
}

// A draft pull request a person looked at: out of draft, so it can merge.
export const readyPull = async ({ gh, url }: PullTarget) => {
  await gh(['pr', 'ready', url]);
};

// Closes it without deleting its branch.
export const closePull = async ({ gh, url }: PullTarget) => {
  await gh(['pr', 'close', url]);
};
