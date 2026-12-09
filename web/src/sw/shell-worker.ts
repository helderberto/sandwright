import { parsePushMessage } from './push-message';
import { notificationTarget } from './notification-target';
import { precacheShell } from './precache';
import {
  dropOldShells,
  requestKind,
  respondTo,
  SHELL_BUILD_PARAM,
  shellCacheName,
} from './shell-cache';
import type { WindowClient, WorkerScope } from './types';

// The worker global has no DOM type here; types.ts names what it offers.
const scope = globalThis as unknown as WorkerScope;
// The page names its build in the worker URL. A new build means a new worker with a fresh cache.
const cacheName = shellCacheName(
  new URL(scope.location.href).searchParams.get(SHELL_BUILD_PARAM) ?? '',
);
const deps = {
  caches: scope.caches,
  fetch: async (request: Request) => fetch(request),
  cacheName,
};

scope.addEventListener('install', (event) => {
  event.waitUntil(precacheShell(deps, scope.location.origin).then(async () => scope.skipWaiting()));
});

scope.addEventListener('activate', (event) => {
  event.waitUntil(
    dropOldShells({ caches: scope.caches, cacheName }).then(async () => scope.clients.claim()),
  );
});

scope.addEventListener('fetch', (event) => {
  const kind = requestKind({ request: event.request, origin: scope.location.origin });
  if (kind !== 'network') {
    event.respondWith(respondTo({ kind, request: event.request }, deps));
  }
});

const openOrFocus = async (url: string): Promise<WindowClient | null> => {
  const [open] = await scope.clients.matchAll({ type: 'window' });
  if (open === undefined) {
    return scope.clients.openWindow(url);
  }
  await open.navigate(url);
  return open.focus();
};

scope.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openOrFocus(notificationTarget(event.notification.data)));
});

// The morning report arrives while the dashboard is closed. A tap opens the Report view.
scope.addEventListener('push', (event) => {
  const { title, body, url } = parsePushMessage(event.data?.text() ?? null);
  event.waitUntil(
    scope.registration.showNotification(title, { body, tag: 'morning-report', data: { url } }),
  );
});
