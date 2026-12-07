import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CHANGES_DIR } from './constants.ts';
import { fragmentOf } from './fragment.ts';
import { nextRelease } from './next-release.ts';
import type { Release } from './types.ts';

async function fragmentFiles(changesDir: string): Promise<readonly string[]> {
  const names = await readdir(changesDir).catch(() => []);
  return names
    .filter((name) => name.endsWith('.md'))
    .toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export async function cutRelease({
  dir,
  date,
}: {
  dir: string;
  date: string;
}): Promise<Release | null> {
  const changelogPath = join(dir, 'CHANGELOG.md');
  const packagePath = join(dir, 'package.json');
  const changesDir = join(dir, CHANGES_DIR);
  const files = await fragmentFiles(changesDir);
  const fragments = await Promise.all(
    files.map(async (name) =>
      fragmentOf({ name, text: await readFile(join(changesDir, name), 'utf8') }),
    ),
  );
  const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
  const release = nextRelease({
    changelog: await readFile(changelogPath, 'utf8'),
    fragments,
    current: pkg.version,
    date,
  });
  if (release === null) {
    return null;
  }
  await writeFile(changelogPath, release.changelog);
  await writeFile(
    packagePath,
    `${JSON.stringify({ ...pkg, version: release.version }, null, 2)}\n`,
  );
  await Promise.all(files.map((name) => rm(join(changesDir, name))));
  return release;
}
