import { readdir, realpath, stat } from 'node:fs/promises';
import { basename, join, relative, sep } from 'node:path';
import { PROJECT_FILE } from './constants.js';
import { isEnvFile } from './parse-project-config.js';

// A package's own files aren't the project's secrets, and node_modules is too big to walk.
const SKIPPED = new Set(['node_modules', '.git']);

const envFilesIn = async (dir: string): Promise<readonly string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        return SKIPPED.has(entry.name) ? [] : envFilesIn(path);
      }
      return entry.isFile() && isEnvFile(entry.name) ? [path] : [];
    }),
  );
  return nested.flat();
};

const checkPath = async ({ repo, path }: { repo: string; path: string }) => {
  const real = await realpath(join(repo, path)).catch(() => null);
  if (real === null) {
    return;
  }
  const at = `${PROJECT_FILE}: copyToWorktree "${path}"`;
  const root = await realpath(repo);
  if (real !== root && !real.startsWith(`${root}${sep}`)) {
    throw new Error(`${at} leads outside the repo`);
  }
  if (!(await stat(real)).isDirectory() || SKIPPED.has(basename(real))) {
    return;
  }
  const [found] = await envFilesIn(real);
  if (found !== undefined) {
    throw new Error(`${at} holds ${relative(root, found)}, an env file. Copy narrower paths`);
  }
};

export const checkCopyPaths = async ({
  repo,
  paths,
}: {
  repo: string;
  paths: readonly string[];
}) => {
  await Promise.all(paths.map((path) => checkPath({ repo, path })));
};
