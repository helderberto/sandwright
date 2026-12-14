import { PROJECT_ID_PATTERN } from '#/projects';
import { isEvidenceName, RUN_ID_PATTERN } from '#/run-state';
import { ALLOWED_HOSTNAMES, LOG_LINES } from './constants.ts';
import { deviceRoute, type DeviceRoute } from './device-route.ts';
import type { SetupStep } from './project-setup.ts';
import { pushRoute, type PushRoute } from './push-route.ts';

export type Route =
  | { readonly kind: 'health' }
  | { readonly kind: 'ready' }
  | { readonly kind: 'machine' }
  | { readonly kind: 'projects' }
  | { readonly kind: 'followUps' }
  | { readonly kind: 'pulls' }
  | { readonly kind: 'runs' }
  | { readonly kind: 'events' }
  | { readonly kind: 'log'; readonly id: string; readonly lines: number }
  | { readonly kind: 'work'; readonly id: string }
  | { readonly kind: 'evidence'; readonly id: string; readonly name: string }
  | { readonly kind: 'static'; readonly pathname: string }
  | { readonly kind: 'notFound' }
  | { readonly kind: 'badRequest' }
  | { readonly kind: 'methodNotAllowed' }
  | { readonly kind: 'action'; readonly action: WriteAction; readonly id: string }
  | { readonly kind: 'projectAction'; readonly action: ProjectAction; readonly id: string }
  | { readonly kind: 'projectSetup'; readonly step: SetupStep }
  | DeviceRoute
  | PushRoute;

export type WriteAction = (typeof WRITE_ACTIONS)[number] | 'stopBatch';

const WRITE_ACTIONS = [
  'resolve',
  'unresolve',
  'stop',
  'retry',
  'continue',
  'discard',
  'approve',
  'fail',
  'ready',
  'close',
] as const;

export type ProjectAction = 'pause' | 'resume';

const PROJECT_SETUP_ROUTE = /^\/api\/projects\/(add|label|triage|status)$/;

const PROJECT_ACTION_ROUTE = /^\/api\/projects\/([^/]+)\/(pause|resume)$/;

const RUN_ROUTE = /^\/api\/runs\/([^/]+)\/(log|work)$/;

const EVIDENCE_ROUTE = /^\/api\/runs\/([^/]+)\/evidence\/([^/]+)$/;

const ACTION_ROUTE = /^\/api\/runs\/([^/]+)\/([^/]+)$/;

const BATCH_STOP_ROUTE = /^\/api\/batches\/([^/]+)\/stop$/;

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
  if (url.pathname === '/api/health/ready') {
    return { kind: 'ready' };
  }
  if (url.pathname === '/api/machine') {
    return { kind: 'machine' };
  }
  if (url.pathname === '/api/projects') {
    return { kind: 'projects' };
  }
  if (url.pathname === '/api/follow-ups') {
    return { kind: 'followUps' };
  }
  if (url.pathname === '/api/pulls') {
    return { kind: 'pulls' };
  }
  if (url.pathname === '/api/runs') {
    return { kind: 'runs' };
  }
  if (url.pathname === '/api/events') {
    return { kind: 'events' };
  }
  const [, evidenceId = '', evidenceName = ''] = EVIDENCE_ROUTE.exec(url.pathname) ?? [];
  if (evidenceName !== '') {
    const id = decode(evidenceId);
    const name = decode(evidenceName);
    return id !== null && RUN_ID_PATTERN.test(id) && name !== null && isEvidenceName(name)
      ? { kind: 'evidence', id, name }
      : { kind: 'notFound' };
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

const isAction = (resource: string | undefined): resource is WriteAction =>
  WRITE_ACTIONS.some((action) => action === resource);

const matchAction = (pathname: string): { encoded: string; action: WriteAction | null } => {
  const batch = BATCH_STOP_ROUTE.exec(pathname);
  if (batch !== null) {
    return { encoded: batch[1] ?? '', action: 'stopBatch' };
  }
  const [, encoded = '', action] = ACTION_ROUTE.exec(pathname) ?? [];
  return { encoded, action: isAction(action) ? action : null };
};

const projectActionRoute = (pathname: string): Route | null => {
  const [, id = '', action] = PROJECT_ACTION_ROUTE.exec(pathname) ?? [];
  if (action !== 'pause' && action !== 'resume') {
    return null;
  }
  return PROJECT_ID_PATTERN.test(id) ? { kind: 'projectAction', action, id } : { kind: 'notFound' };
};

const actionRoute = (url: string): Route => {
  const pathname = new URL(url, 'http://localhost').pathname;
  const [, step] = PROJECT_SETUP_ROUTE.exec(pathname) ?? [];
  if (step === 'add' || step === 'label' || step === 'triage' || step === 'status') {
    return { kind: 'projectSetup', step };
  }
  const project = projectActionRoute(pathname);
  if (project !== null) {
    return project;
  }
  const { encoded, action } = matchAction(pathname);
  if (action === null) {
    return { kind: 'methodNotAllowed' };
  }
  const id = decode(encoded);
  return id === null || !RUN_ID_PATTERN.test(id)
    ? { kind: 'notFound' }
    : { kind: 'action', action, id };
};

export const routeRequest = ({
  method,
  url,
}: {
  method: string | undefined;
  url: string | undefined;
}): Route => {
  const rawPath = url?.startsWith('/') === true ? new URL(url, 'http://localhost').pathname : null;
  const own =
    rawPath === null
      ? null
      : (deviceRoute({ method, pathname: rawPath }) ?? pushRoute({ method, pathname: rawPath }));
  if (own !== null) {
    return own;
  }
  if (method === 'POST' && url?.startsWith('/') === true) {
    return actionRoute(url);
  }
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
