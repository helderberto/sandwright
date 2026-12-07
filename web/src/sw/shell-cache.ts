export const OFFLINE_TITLE = 'Can’t reach sandwright on this machine';

export const SHELL_BUILD_PARAM = 'build';

const SHELL_PREFIX = 'sandwright-shell-';

const OFFLINE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>sandwright</title>
  </head>
  <body style="font-family: system-ui, sans-serif; max-width: 36rem; margin: 4rem auto; padding: 0 1rem">
    <h1>${OFFLINE_TITLE}</h1>
    <p>Start the dashboard in a terminal, then reload:</p>
    <pre>sandwright dashboard</pre>
    <p><a href="/">Reload</a></p>
  </body>
</html>
`;

export type RequestKind = 'network' | 'page' | 'shell';

export interface RequestFacts {
  readonly method: string;
  readonly url: string;
  readonly mode: RequestMode;
}

export interface ShellCache {
  readonly match: (request: Request) => Promise<Response | undefined>;
  readonly put: (request: Request, response: Response) => Promise<void>;
}

export interface ShellCaches {
  readonly open: (name: string) => Promise<ShellCache>;
  readonly keys: () => Promise<readonly string[]>;
  readonly delete: (name: string) => Promise<boolean>;
}

export interface ShellDeps {
  readonly caches: ShellCaches;
  readonly fetch: (request: Request) => Promise<Response>;
  readonly cacheName: string;
}

// Each build gets its own cache, so a new build never mixes with an old shell.
export const shellCacheName = (build: string): string => `${SHELL_PREFIX}${build}`;

// The worker URL carries the page's build: a new build registers a new worker.
export const shellWorkerUrl = ({
  workerUrl,
  build,
}: {
  readonly workerUrl: string;
  readonly build: string;
}): string => `${workerUrl}?${SHELL_BUILD_PARAM}=${encodeURIComponent(build)}`;

const hasExtension = (pathname: string): boolean => /\.[^/]+$/.test(pathname);

// Run data never touches the cache: API calls and the live connection always go to the network.
export const requestKind = ({
  request,
  origin,
}: {
  readonly request: RequestFacts;
  readonly origin: string;
}): RequestKind => {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== origin || url.pathname.startsWith('/api/')) {
    return 'network';
  }
  if (request.mode === 'navigate') {
    return 'page';
  }
  return hasExtension(url.pathname) ? 'shell' : 'network';
};

const offline = (): Response =>
  new Response(OFFLINE_HTML, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });

const fromShell = async ({ request, deps }: { request: Request; deps: ShellDeps }) => {
  const cache = await deps.caches.open(deps.cacheName);
  const cached = await cache.match(request);
  if (cached !== undefined) {
    return cached;
  }
  const response = await deps.fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
};

// The page holds this start's write token, so it always comes from the network.
export const respondTo = async (
  { kind, request }: { readonly kind: Exclude<RequestKind, 'network'>; readonly request: Request },
  deps: ShellDeps,
): Promise<Response> => {
  if (kind === 'shell') {
    return fromShell({ request, deps });
  }
  return deps.fetch(request).catch(offline);
};

export const dropOldShells = async ({
  caches,
  cacheName,
}: {
  readonly caches: ShellCaches;
  readonly cacheName: string;
}): Promise<void> => {
  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith(SHELL_PREFIX) && name !== cacheName)
      .map(async (name) => caches.delete(name)),
  );
};
