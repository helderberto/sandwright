import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// The shell worker reads this file on install. web/src/sw/precache.ts names it too.
const PRECACHE_FILE = 'precache.json';

// Fonts stay out: the page loads only the subsets it needs, and the worker caches those then.
export const writePrecacheList = async (dist: string): Promise<void> => {
  const files = (await readdir(join(dist, 'assets')))
    .filter((name) => /\.(?:js|css)$/.test(name))
    .toSorted()
    .map((name) => `/assets/${name}`);
  await writeFile(join(dist, PRECACHE_FILE), JSON.stringify(files));
};
