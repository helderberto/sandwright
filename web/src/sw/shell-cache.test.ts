import {
  dropOldShells,
  OFFLINE_TITLE,
  requestKind,
  respondTo,
  shellCacheName,
  type ShellCache,
  type ShellCaches,
} from './shell-cache';

const ORIGIN = 'http://localhost:4477';

const fakeCaches = (names: readonly string[] = []) => {
  const stores = new Map<string, Map<string, Response>>(names.map((name) => [name, new Map()]));
  const open = (name: string): ShellCache => {
    const store = stores.get(name) ?? new Map<string, Response>();
    stores.set(name, store);
    return {
      match: async (request) => store.get(request.url)?.clone(),
      put: async (request, response) => {
        store.set(request.url, response);
      },
    };
  };
  const caches: ShellCaches = {
    open: async (name) => open(name),
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  return { caches, stores };
};

const get = (path: string, mode: RequestMode = 'cors') => ({
  method: 'GET',
  url: `${ORIGIN}${path}`,
  mode,
});

describe('requestKind', () => {
  it.each([
    ['/assets/index-abc123.js'],
    ['/assets/index-abc123.css'],
    ['/assets/archivo-latin.woff2'],
    ['/app-icon-192.png'],
    ['/manifest.webmanifest'],
  ])('keeps %s in the shell', (path) => {
    expect(requestKind({ request: get(path), origin: ORIGIN })).toBe('shell');
  });

  it.each([['/api/runs'], ['/api/events'], ['/api/runs/x/log?lines=200'], ['/api/runs.json']])(
    'always sends %s to the network',
    (path) => {
      expect(requestKind({ request: get(path), origin: ORIGIN })).toBe('network');
    },
  );

  it('sends a write to the network', () => {
    const request = { ...get('/assets/app.js'), method: 'POST' };

    expect(requestKind({ request, origin: ORIGIN })).toBe('network');
  });

  it('sends another origin to the network', () => {
    const request = { method: 'GET', url: 'https://example.com/a.js', mode: 'cors' as const };

    expect(requestKind({ request, origin: ORIGIN })).toBe('network');
  });

  it('treats a navigation as the page, even to a path with no extension', () => {
    expect(requestKind({ request: get('/runs/fix-1', 'navigate'), origin: ORIGIN })).toBe('page');
  });
});

describe('respondTo', () => {
  it('caches a shell file, then serves it from the cache', async () => {
    const { caches, stores } = fakeCaches();
    const fetch = vi.fn(async () => new Response('js', { status: 200 }));
    const deps = { caches, fetch, cacheName: shellCacheName('b1') };
    const request = new Request(`${ORIGIN}/assets/app.js`);

    const first = await respondTo({ kind: 'shell', request }, deps);
    const second = await respondTo({ kind: 'shell', request }, deps);

    expect(await first.text()).toBe('js');
    expect(await second.text()).toBe('js');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(stores.get('sandwright-shell-b1')?.has(request.url)).toBe(true);
  });

  it('never caches a failed shell response', async () => {
    const { caches, stores } = fakeCaches();
    const fetch = vi.fn(async () => new Response('', { status: 401 }));
    const request = new Request(`${ORIGIN}/assets/app.js`);

    const response = await respondTo(
      { kind: 'shell', request },
      { caches, fetch, cacheName: 'sandwright-shell-b1' },
    );

    expect(response.status).toBe(401);
    expect(stores.get('sandwright-shell-b1')?.size ?? 0).toBe(0);
  });

  it('fetches the page from the network each time, and never caches it', async () => {
    const { caches, stores } = fakeCaches();
    const fetch = vi.fn(async () => new Response('<div id="root"></div>'));
    const request = new Request(`${ORIGIN}/`);
    const deps = { caches, fetch, cacheName: 'sandwright-shell-b1' };

    await respondTo({ kind: 'page', request }, deps);
    await respondTo({ kind: 'page', request }, deps);

    expect(fetch).toHaveBeenCalledTimes(2);
    expect([...stores.values()].every((store) => store.size === 0)).toBe(true);
  });

  it('shows how to start the dashboard when the page cannot be reached', async () => {
    const { caches } = fakeCaches();
    const fetch = vi.fn(async () => Promise.reject(new TypeError('Failed to fetch')));

    const response = await respondTo(
      { kind: 'page', request: new Request(`${ORIGIN}/`) },
      { caches, fetch, cacheName: 'sandwright-shell-b1' },
    );
    const html = await response.text();

    expect(response.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(html).toContain(OFFLINE_TITLE);
    expect(html).toContain('sandwright dashboard');
  });
});

describe('dropOldShells', () => {
  it('replaces the cached shell of an older build, and keeps other caches', async () => {
    const { caches, stores } = fakeCaches(['sandwright-shell-b1', 'sandwright-shell-b2', 'other']);

    await dropOldShells({ caches, cacheName: shellCacheName('b2') });

    expect([...stores.keys()]).toEqual(['sandwright-shell-b2', 'other']);
  });
});
