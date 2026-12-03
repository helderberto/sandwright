import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { nextRelease } from './next-release.ts';
import type { Release } from './types.ts';

export async function cutRelease({
  dir,
  date,
}: {
  dir: string;
  date: string;
}): Promise<Release | null> {
  const changelogPath = join(dir, 'CHANGELOG.md');
  const packagePath = join(dir, 'package.json');
  const pkg = JSON.parse(await readFile(packagePath, 'utf8'));
  const release = nextRelease({
    changelog: await readFile(changelogPath, 'utf8'),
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
  return release;
}
