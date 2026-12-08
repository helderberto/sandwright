import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { allowedActions, createActionDeps, type ActionDeps } from '#/actions';
import { isProcessAlive, readRunRecords, runsSignature } from '#/run-state';
import { createRedact, redactRecord, triageRuns } from '#/shared';
import { checkSession, type DeviceFiles } from '#/devices';
import { generateToken } from './auth.ts';
import { BIND_HOST, LAN_BIND_HOST, PING_MS, POLL_MS, SECURITY_HEADERS } from './constants.ts';
import { streamRuns } from './events.ts';
import { health } from './health.ts';
import { NO_MACHINE_STATE, type MachineState } from './machine-state.ts';
import { isLocal, remoteRule } from './remote-access.ts';
import { serveDeviceRoute } from './serve-device-route.ts';
import { serveLog } from './serve-log.ts';
import { serveStatic } from './serve-static.ts';
import { serveProjects } from './serve-projects.ts';
import { serveWork } from './serve-work.ts';
import { serveProjectWrite } from './serve-project-write.ts';
import { serveWrite } from './serve-write.ts';
import { isAllowedHost, routeRequest } from './route.ts';
import { sendError, sendJson } from './respond.ts';
import { sessionSignal } from './session-signal.ts';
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
  // Set by --lan: listen on every interface. Other devices need a session, from pairing.
  readonly lan?: { readonly hostnames: readonly string[]; readonly devices: DeviceFiles } | null;
  readonly now?: () => number;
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
  const route = routeRequest({ method: req.method, url: req.url });
  const now = options.now ?? Date.now;
  const local =
    lan === null ||
    isLocal({ remoteAddress: req.socket.remoteAddress, host: req.headers.host, port });
  // Another device never writes, and says so before asking for its session.
  const rule = local ? 'open' : remoteRule(route.kind);
  if (rule === 'forbidden') {
    return sendError({ res, status: 403 });
  }
  const session = () =>
    lan === null ||
    checkSession({ files: lan.devices, cookie: req.headers.cookie, now: now() }) !== null;
  if (rule === 'session' && !session()) {
    return sendJson({ res, status: 401, body: { error: 'Unauthorized' } });
  }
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
      const open = AbortSignal.any([closed.signal, signal]);
      // A revoked device's stream ends at the next check, not when it reconnects.
      const live =
        rule === 'session'
          ? sessionSignal({
              check: session,
              ms: sources.pollMs,
              signal: open,
              onEnd: () => res.end(),
            })
          : open;
      return streamRuns({ res, sources, signal: live });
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
        csrfToken: local ? csrfToken : null,
      });
    case 'action': {
      const { runsDir, controlDir, logsDir, publishRun } = options;
      const deps = createActionDeps({ runsDir, controlDir, logsDir, publishRun });
      const context = { port, csrfToken, lan: !local, deps };
      return serveWrite({ req, res, route, context });
    }
    case 'projectAction': {
      const context = { port, csrfToken, lan: !local, controlDir: options.controlDir };
      const readMachine = options.readMachine ?? (async () => NO_MACHINE_STATE);
      return serveProjectWrite({ req, res, route, context: { ...context, readMachine } });
    }
    case 'pair':
    case 'openPairing':
    case 'devices':
    case 'revokeDevice':
      return serveDeviceRoute({ req, res, route, context: { lan, port, csrfToken, now } });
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
