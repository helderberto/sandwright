import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { readRunRecords, runsSignature } from '#/run-state';
import { authorize } from './auth.ts';
import {
  BIND_HOST,
  LAN_BIND_HOST,
  MISSING_DIST_HTML,
  PING_MS,
  POLL_MS,
  SECURITY_HEADERS,
} from './constants.ts';
import { streamRuns } from './events.ts';
import { logLines } from './log-lines.ts';
import { readLogTail } from './read-log.ts';
import { isAllowedHost, routeRequest } from './route.ts';
import { fileSize, sendAuth, sendError, sendFile, sendJson } from './respond.ts';
import { INDEX_FILE, isAppRoute, isInside, staticPath } from './static-file.ts';

export interface DashboardOptions {
  readonly port: number;
  readonly runsDir: string;
  readonly logsDir: string;
  readonly distDir: string;
  readonly version: string;
  readonly pollMs?: number;
  readonly pingMs?: number;
  // Set by --lan: listen on every interface, and let in only requests with the token.
  readonly lan?: { readonly token: string; readonly hostnames: readonly string[] } | null;
}

export interface Dashboard {
  readonly port: number;
  readonly close: () => Promise<void>;
}

const serveStatic = async ({
  res,
  distDir,
  pathname,
}: {
  res: ServerResponse;
  distDir: string;
  pathname: string;
}) => {
  const index = join(distDir, INDEX_FILE);
  const indexSize = await fileSize(index);
  if (indexSize === null) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(MISSING_DIST_HTML);
    return;
  }
  const path = staticPath({ root: distDir, pathname });
  const size = path === null ? null : await fileSize(path);
  if (path !== null && size !== null) {
    sendFile({ res, path, size });
  } else if (path !== null && isAppRoute(pathname)) {
    sendFile({ res, path: index, size: indexSize });
  } else {
    sendError({ res, status: 404 });
  }
};

const serveLog = async ({
  res,
  options,
  route,
}: {
  res: ServerResponse;
  options: DashboardOptions;
  route: { id: string; lines: number };
}) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const record = records.find(({ id }) => id === route.id);
  // Only a log a record names, and only inside the logs folder, whatever the record says.
  if (record === undefined || !isInside({ root: options.logsDir, path: record.logPath })) {
    sendError({ res, status: 404 });
    return;
  }
  const tail = await readLogTail({ path: record.logPath });
  sendJson({ res, status: 200, body: { lines: logLines({ ...tail, count: route.lines }) } });
};

const handle = async ({
  req,
  res,
  options,
  port,
  signal,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  options: DashboardOptions;
  port: number;
  signal: AbortSignal;
}) => {
  Object.entries(SECURITY_HEADERS).forEach(([name, value]) => res.setHeader(name, value));
  const lan = options.lan ?? null;
  if (!isAllowedHost({ host: req.headers.host, port, hostnames: lan?.hostnames })) {
    sendError({ res, status: 403 });
    return;
  }
  const decision =
    lan === null || req.url === undefined
      ? ({ kind: 'allow' } as const)
      : authorize({ token: lan.token, url: req.url, cookie: req.headers.cookie });
  if (decision.kind !== 'allow') {
    sendAuth({ res, decision, api: req.url?.startsWith('/api') === true });
    return;
  }
  const route = routeRequest({ method: req.method, url: req.url });
  const readRuns = () => readRunRecords({ dir: options.runsDir });
  switch (route.kind) {
    case 'health':
      return sendJson({ res, status: 200, body: { ok: true, version: options.version } });
    case 'runs':
      return sendJson({ res, status: 200, body: { runs: await readRuns() } });
    case 'log':
      return serveLog({ res, options, route });
    case 'events': {
      const closed = new AbortController();
      req.once('close', () => closed.abort());
      const sources = {
        readRuns,
        signature: () => runsSignature(options.runsDir),
        pollMs: options.pollMs ?? POLL_MS,
        pingMs: options.pingMs ?? PING_MS,
      };
      return streamRuns({ res, sources, signal: AbortSignal.any([closed.signal, signal]) });
    }
    case 'static':
      return serveStatic({ res, distDir: options.distDir, pathname: route.pathname });
    case 'methodNotAllowed':
      res.setHeader('Allow', 'GET');
      return sendJson({ res, status: 405, body: { error: 'Method not allowed' } });
    case 'badRequest':
      return sendJson({ res, status: 400, body: { error: 'Bad request' } });
    case 'notFound':
      return sendError({ res, status: 404 });
  }
};

export const startDashboard = async (options: DashboardOptions): Promise<Dashboard> => {
  const stopping = new AbortController();
  const server = createServer((req, res) => {
    const { port } = server.address() as AddressInfo;
    handle({ req, res, options, port, signal: stopping.signal }).catch(() => {
      if (!res.headersSent) {
        sendJson({ res, status: 500, body: { error: 'Internal error' } });
      } else {
        res.end();
      }
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(options.port, options.lan ? LAN_BIND_HOST : BIND_HOST, () => resolve());
  });
  return {
    port: (server.address() as AddressInfo).port,
    close: async () => {
      stopping.abort();
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
};
