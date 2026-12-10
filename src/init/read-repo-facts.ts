import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { RepoFacts } from './types.ts';

const SKIPPED = new Set(['node_modules', '.git', 'dist', 'build', '.next', 'vendor']);
const MAX_DEPTH = 4;
const PARSED = [
  'package.json',
  'Makefile',
  'justfile',
  'Justfile',
  'pnpm-workspace.yaml',
  '.env.example',
  'compose.yaml',
  'compose.yml',
  'docker-compose.yaml',
  'docker-compose.yml',
];

const walk = async ({ repo, dir, depth }: { repo: string; dir: string; depth: number }) => {
  const entries = await readdir(join(repo, dir), { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry): Promise<readonly string[]> => {
      const path = dir === '' ? entry.name : `${dir}/${entry.name}`;
      if (entry.isFile()) {
        return [path];
      }
      return entry.isDirectory() && !SKIPPED.has(entry.name) && depth < MAX_DEPTH
        ? walk({ repo, dir: path, depth: depth + 1 })
        : [];
    }),
  );
  return nested.flat();
};

export const readRepoFacts = async (repo: string): Promise<RepoFacts> => {
  const files = await walk({ repo, dir: '', depth: 0 });
  const read = await Promise.all(
    PARSED.filter((name) => files.includes(name)).map(
      async (name) => [name, await readFile(join(repo, name), 'utf8')] as const,
    ),
  );
  return { files, contents: Object.fromEntries(read) };
};
