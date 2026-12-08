import { precacheShell, PRECACHE_FILE } from './precache';
import type { ShellCache, ShellCaches } from './shell-cache';

const ORIGIN = 'http://localhost:4477';

const fakeCaches = () => {
  const store = new Map<string, Response>();
  const cache: ShellCache = {
    match: async (request) => store.get(request.url),
    put: async (request, response) => {
      store.set(request.url, response);
    },
  };
  const caches: ShellCaches = {
    open: async () => cache,
    keys: async () => [],
    delete: async () => false,
  };
  return { caches, store };
};

const serve = (files: Record<string, Response>) =>
  vi.fn(async (request: Request) => {
    const path = new URL(request.url).pathname;
    return files[path] ?? new Response('', { status: 404 });
  });

describe('precacheShell', () => {
  it('caches every file the build lists, so a screen opened offline still loads', async () => {
    const { caches, store } = fakeCaches();
    const fetch = serve({
      [`/${PRECACHE_FILE}`]: Response.json(['/assets/index-a.js', '/assets/settings-b.js']),
      '/assets/index-a.js': new Response('entry'),
      '/assets/settings-b.js': new Response('settings'),
    });

    await precacheShell({ caches, fetch, cacheName: 'sandwright-shell-b1' }, ORIGIN);

    expect(await store.get(`${ORIGIN}/assets/settings-b.js`)?.text()).toBe('settings');
    expect(store.has(`${ORIGIN}/assets/index-a.js`)).toBe(true);
  });

  it('skips a file that fails, and caches the rest', async () => {
    const { caches, store } = fakeCaches();
    const fetch = serve({
      [`/${PRECACHE_FILE}`]: Response.json(['/assets/gone.js', '/assets/index-a.js']),
      '/assets/index-a.js': new Response('entry'),
    });

    await precacheShell({ caches, fetch, cacheName: 'sandwright-shell-b1' }, ORIGIN);

    expect([...store.keys()]).toEqual([`${ORIGIN}/assets/index-a.js`]);
  });

  it('caches nothing when the build has no list, or the server is gone', async () => {
    const { caches, store } = fakeCaches();
    const offline = vi.fn(async () => Promise.reject(new TypeError('Failed to fetch')));

    await precacheShell({ caches, fetch: serve({}), cacheName: 'b1' }, ORIGIN);
    await precacheShell({ caches, fetch: offline, cacheName: 'b1' }, ORIGIN);

    expect(store.size).toBe(0);
  });
});
