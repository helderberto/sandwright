import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { BRIEFS_DIR } from './constants.js';

export const findBriefs = async (repo: string) => {
  const dir = join(repo, BRIEFS_DIR);
  const names = await readdir(dir).catch(() => [] as string[]);
  const briefs = names
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => join(dir, name));
  if (briefs.length === 0) {
    throw new Error(`No briefs: pass brief files, or add them to ${BRIEFS_DIR}/`);
  }
  return briefs;
};
