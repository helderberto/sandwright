import { RUN_ID_PATTERN } from '#/run-state';
import { ALLOWED_HOSTNAMES, LOG_LINES } from './constants.ts';

export type Route =
  | { readonly kind: 'health' }
  | { readonly kind: 'runs' }
  | { readonly kind: 'events' }
  | { readonly kind: 'log'; readonly id: string; readonly lines: number }
  | { readonly kind: 'work'; readonly id: string }
  | { readonly kind: 'static'; readonly pathname: string }
  | { readonly kind: 'notFound' }
  | { readonly kind: 'badRequest' }
  | { readonly kind: 'methodNotAllowed' };

const RUN_ROUTE = /^\/api\/runs\/([^/]+)\/(log|work)$/;

// A page on another site can point a name it controls at 127.0.0.1; its requests carry that name.
export const isAllowedHost = ({
  host,
  port,
  hostnames = ALLOWED_HOSTNAMES,
}: {
  host: string | undefined;
  port: number;
  hostnames?: readonly string[];
}) => hostnames.some((name) => host?.toLowerCase() === `${name}:${port}`);

export const lineCount = (value: string | null) => {
  const parsed = value === null ? Number.NaN : Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return LOG_LINES.default;
  }
  return Math.min(parsed, LOG_LINES.max);
};

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
};

const apiRoute = (url: URL): Route => {
  if (url.pathname === '/api/health') {
    return { kind: 'health' };
  }
  if (url.pathname === '/api/runs') {
    return { kind: 'runs' };
  }
  if (url.pathname === '/api/events') {
    return { kind: 'events' };
  }
  const [, encoded = '', resource] = RUN_ROUTE.exec(url.pathname) ?? [];
  const id = decode(encoded);
  if (id === null || !RUN_ID_PATTERN.test(id)) {
    return { kind: 'notFound' };
  }
  return resource === 'work'
    ? { kind: 'work', id }
    : { kind: 'log', id, lines: lineCount(url.searchParams.get('lines')) };
};

export const routeRequest = ({
  method,
  url,
}: {
  method: string | undefined;
  url: string | undefined;
}): Route => {
  if (method !== 'GET') {
    return { kind: 'methodNotAllowed' };
  }
  if (url === undefined || !url.startsWith('/')) {
    return { kind: 'badRequest' };
  }
  const parsed = new URL(url, 'http://localhost');
  if (parsed.pathname === '/api' || parsed.pathname.startsWith('/api/')) {
    return apiRoute(parsed);
  }
  const pathname = decode(parsed.pathname);
  return pathname === null || pathname.includes('\0')
    ? { kind: 'badRequest' }
    : { kind: 'static', pathname };
};
