import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { projectId } from '#/projects';
import { FLAKY_DIR } from './constants.ts';
import type { FlakyList } from './types.ts';

const flakyPath = ({ dir, repo }: { dir: string; repo: string }) =>
  join(dir, FLAKY_DIR, `${projectId(repo)}.json`);

// A project with no file, or one sandwright can't read, has seen no flaky tests.
export const readFlaky = async (file: { dir: string; repo: string }): Promise<FlakyList> => {
  try {
    const value: unknown = JSON.parse(await readFile(flakyPath(file), 'utf8'));
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? (value as FlakyList)
      : {};
  } catch {
    return {};
  }
};

export const writeFlaky = async ({
  dir,
  repo,
  list,
}: {
  dir: string;
  repo: string;
  list: FlakyList;
}) => {
  await mkdir(join(dir, FLAKY_DIR), { recursive: true });
  await writeFile(flakyPath({ dir, repo }), `${JSON.stringify(list)}\n`);
};
