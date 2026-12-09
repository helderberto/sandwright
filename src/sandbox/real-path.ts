import { realpathSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

// The real path, even when the last parts don't exist yet: the nearest folder that does is resolved.
export const realPath = (path: string): string => {
  try {
    return realpathSync(path);
  } catch {
    const parent = dirname(path);
    return parent === path ? path : join(realPath(parent), basename(path));
  }
};
