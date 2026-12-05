import { readFile } from 'node:fs/promises';

const PACKAGE_JSON = new URL('../../package.json', import.meta.url);

export const packageVersion = async (path: URL | string = PACKAGE_JSON) => {
  const text = await readFile(path, 'utf8');
  const { version } = JSON.parse(text) as { version?: unknown };
  return typeof version === 'string' ? version : 'unknown';
};
