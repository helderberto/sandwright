import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { allowedActions, createActionDeps, type ActionDeps } from '#/actions';
import { isProcessAlive, readRunRecords, runsSignature } from '#/run-state';
import { createRedact, redactRecord, triageRuns } from '#/shared';
import { authorize, generateToken } from './auth.ts';
import { BIND_HOST, LAN_BIND_HOST, PING_MS, POLL_MS, SECURITY_HEADERS } from './constants.ts';
import { streamRuns } from './events.ts';
import { health } from './health.ts';
import { NO_MACHINE_STATE, type MachineState } from './machine-state.ts';
import { readRunLog } from './read-run-log.ts';
import { serveStatic } from './serve-static.ts';
import { serveProjects } from './serve-projects.ts';
import { serveWork } from './serve-work.ts';
import { serveWrite } from './serve-write.ts';
import { isAllowedHost, routeRequest } from './route.ts';
import { sendAuth, sendError, sendJson } from './respond.ts';
import { isWorkerScript } from './static-file.ts';

export interface DashboardOptions {
  readonly port: number;
  readonly runsDir: string;
  readonly logsDir: string;
  // Where stop requests go, for the run process to pick up.
  readonly controlDir: string;
  readonly distDir: string;
  readonly version: string;
  // The version in the package.json it started from, read again on each health check.
  readonly installedVersion?: () => Promise<string>;
  readonly pollMs?: number;
  readonly pingMs?: number;
  // Set by --lan: listen on every interface, and let in only requests with the token.
  readonly lan?: { readonly token: string; readonly hostnames: readonly string[] } | null;
  // The agent's secret values sandwright knows for these repos, only ever to mask them.
  readonly readSecrets?: (repos: readonly string[]) => readonly string[];
  // The agent cap and live watches, for the control rail.
  readonly readMachine?: () => Promise<MachineState>;
  // Opens the pull request of a run you approve over its reviewer.
  readonly publishRun?: ActionDeps['publishRun'];
}

const noSecrets = () => [];

// Every record masked before it leaves: token shapes, and the secret values of its repo.
const readMaskedRuns = async (options: DashboardOptions) => {
  const records = await readRunRecords({ dir: options.runsDir });
  const readSecrets = options.readSecrets ?? noSecrets;
  const redact = createRedact(readSecrets([...new Set(records.map(({ repo }) => repo))]));
  const triage = triageRuns({ runs: records });
  return records.map((record) => ({
    ...redactRecord({ record, redact }),
    allowedActions: allowedActions(record, isProcessAlive),
    triage: triage.get(record.id),
  }));
};

export interface Dashboard {
  readonly port: number;
  readonly close: () => Promise<void>;
}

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
  const lines =
    record === undefined
      ? null
      : await readRunLog({
          logPath: record.logPath,
          logsDir: options.logsDir,
          count: route.lines,
          secrets: (options.readSecrets ?? noSecrets)([record.repo]),
        });
  if (lines === null) {
    sendError({ res, status: 404 });
    return;
  }
  sendJson({ res, status: 200, body: { lines } });
};

const handle = async ({
  req,
  res,
  options,
  port,
  signal,
  csrfToken,
}: {
  req: IncomingMessage;
  res: ServerResponse;
  options: DashboardOptions;
  port: number;
  signal: AbortSignal;
  csrfToken: string;
}) => {
  Object.entries(SECURITY_HEADERS).forEach(([name, value]) => res.setHeader(name, value));
  const lan = options.lan ?? null;
  if (!isAllowedHost({ host: req.headers.host, port, hostnames: lan?.hostnames })) {
    sendError({ res, status: 403 });
    return;
  }
  // LAN mode never writes, and says so before asking for its token.
  if (lan !== null && req.method === 'POST') {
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
  const readRuns = () => readMaskedRuns(options);
  switch (route.kind) {
    case 'health':
      return sendJson({ res, status: 200, body: await health(options) });
    case 'machine':
      return sendJson({
        res,
        status: 200,
        body: await (options.readMachine?.() ?? NO_MACHINE_STATE),
      });
    case 'projects':
      return serveProjects({ res, runsDir: options.runsDir });
    case 'runs':
      return sendJson({ res, status: 200, body: { runs: await readRuns() } });
    case 'log':
      return serveLog({ res, options, route });
    case 'work':
      return serveWork({ res, options, id: route.id });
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
      // The worker's script lives in /assets/, yet it serves the whole dashboard.
      if (
        isWorkerScript({ serviceWorker: req.headers['service-worker'], pathname: route.pathname })
      ) {
        res.setHeader('Service-Worker-Allowed', '/');
      }
      return serveStatic({
        res,
        distDir: options.distDir,
        pathname: route.pathname,
        csrfToken: lan === null ? csrfToken : null,
      });
    case 'action': {
      const { runsDir, controlDir, logsDir, publishRun } = options;
      const deps = createActionDeps({ runsDir, controlDir, logsDir, publishRun });
      const context = { port, csrfToken, lan: lan !== null, deps };
      return serveWrite({ req, res, route, context });
    }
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
  // Made fresh on each start, and only ever sent inside the page.
  const csrfToken = generateToken();
  const server = createServer((req, res) => {
    const { port } = server.address() as AddressInfo;
    handle({ req, res, options, port, signal: stopping.signal, csrfToken }).catch(() => {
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
