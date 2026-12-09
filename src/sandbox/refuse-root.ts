import { relative, sep } from 'node:path';
import { REFUSED_PREFIXES } from './constants.ts';

const isWithin = ({ path, root }: { path: string; root: string }) => {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..') && !rel.startsWith(sep));
};

// Why a folder can't be a read-only mount, or null when it can. A mount shows its whole tree.
export const refusalOf = ({
  path,
  home,
  holdsGit,
}: {
  path: string;
  home: string;
  holdsGit: (path: string) => boolean;
}): string | null => {
  if (isWithin({ path: home, root: path })) {
    return `${path} is the home or holds it, so it would expose the host's secrets`;
  }
  if (REFUSED_PREFIXES.some((root) => isWithin({ path, root }))) {
    return `${path} is a host mount that holds other files`;
  }
  if (holdsGit(path)) {
    return `${path} holds a .git, so it would expose a repo's control files`;
  }
  return null;
};
