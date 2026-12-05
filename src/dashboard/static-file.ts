import { extname, isAbsolute, join, relative, resolve } from 'node:path';
import { CONTENT_TYPES, FALLBACK_CONTENT_TYPE } from './constants.ts';

export const INDEX_FILE = 'index.html';

export const isInside = ({ root, path }: { root: string; path: string }) => {
  const rel = relative(resolve(root), resolve(path));
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
};

// The file a URL path names under root, or null when it would leave root.
export const staticPath = ({ root, pathname }: { root: string; pathname: string }) => {
  const file = pathname.endsWith('/') ? `${pathname}${INDEX_FILE}` : pathname;
  const path = resolve(join(root, file));
  return isInside({ root, path }) ? path : null;
};

export const contentTypeFor = (path: string) =>
  CONTENT_TYPES[extname(path).toLowerCase()] ?? FALLBACK_CONTENT_TYPE;

// The UI routes paths like /runs/<id> itself; a missing file with an extension is a real 404.
export const isAppRoute = (pathname: string) => extname(pathname) === '';
