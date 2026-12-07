import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { packageVersion } from './package-version.ts';

// A rebuild of the page rewrites index.html, so its time tells a new build apart.
export const installStamp = async ({
  packagePath,
  distDir,
}: {
  packagePath?: string;
  distDir: string;
}) => {
  const index = await stat(join(distDir, 'index.html')).catch(() => null);
  return `${await packageVersion(packagePath)} ${index?.mtimeMs ?? 'unbuilt'}`;
};
