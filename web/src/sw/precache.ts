import type { ShellDeps } from './shell-cache';

// `npm run dashboard:build` writes this list. A screen loaded on demand must still open offline.
export const PRECACHE_FILE = 'precache.json';

const readList = async ({ fetch }: ShellDeps, origin: string): Promise<readonly string[]> => {
  const response = await fetch(new Request(`${origin}/${PRECACHE_FILE}`, { cache: 'no-store' }));
  const list: unknown = response.ok ? await response.json() : [];
  return Array.isArray(list) ? list.filter((file) => typeof file === 'string') : [];
};

// An install never fails over a missing file: the worker caches the rest as the page asks.
export const precacheShell = async (deps: ShellDeps, origin: string): Promise<void> => {
  const files = await readList(deps, origin).catch(() => []);
  const cache = await deps.caches.open(deps.cacheName);
  await Promise.all(
    files.map(async (file) => {
      const request = new Request(new URL(file, origin));
      const response = await deps.fetch(request).catch(() => null);
      if (response?.ok === true) {
        await cache.put(request, response);
      }
    }),
  );
};
