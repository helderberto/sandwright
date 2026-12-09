import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { refusalOf } from './refuse-root.ts';

const holdsGit = (path: string) => existsSync(join(path, '.git'));

// A symlink to the home would slip past a check on its own name, so the real path is judged.
const realOf = (path: string) => {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
};

// Stops a run whose read-only mounts would expose the home, a repo's .git or a host mount.
export const assertMounts = ({ paths, home }: { paths: readonly string[]; home: string }) => {
  const realHome = realOf(home);
  paths.forEach((path) => {
    const refusal = refusalOf({ path: realOf(path), home: realHome, holdsGit });
    if (refusal !== null) {
      throw new Error(`Refusing to mount ${refusal}`);
    }
  });
};
