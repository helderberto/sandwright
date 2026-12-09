import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createActionDeps } from '#/actions';
import { runsSignature } from '#/run-state';
import { recordDeviceAction, type DeviceAction } from '#/devices';
import { generateToken } from './auth.ts';
import { BIND_HOST, LAN_BIND_HOST, PING_MS, POLL_MS, SECURITY_HEADERS } from './constants.ts';
import { streamRuns } from './events.ts';
import { health } from './health.ts';
import { NO_MACHINE_STATE } from './machine-state.ts';
import { readMaskedRuns } from './read-masked-runs.ts';
import { accessLogger } from './log-access.ts';
import { remoteRule } from './remote-access.ts';
import { isStillAllowed } from './remote-gate.ts';
import { serveDeviceRoute } from './serve-device-route.ts';
import { serveLog } from './serve-log.ts';
import { serveStatic } from './serve-static.ts';
import { serveProjects } from './serve-projects.ts';
import { serveWork } from './serve-work.ts';
import { serveProjectWrite } from './serve-project-write.ts';
import { serveWrite } from './serve-write.ts';
import { routeRequest } from './route.ts';
import { writeContext } from './write-context.ts';
import { pageCsrf } from './device-guard.ts';
import { deviceFor, requestAccess } from './request-access.ts';
import { sendError, sendJson } from './respond.ts';
import { sessionSignal } from './session-signal.ts';
import { isWorkerScript } from './static-file.ts';
import type { Dashboard, DashboardOptions } from './types.ts';

export type { Dashboard, DashboardOptions } from './types.ts';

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
  const access = await requestAccess({
    headers: req.headers,
    method: req.method,
    remoteAddress: req.socket.remoteAddress,
    port,
    options,
  });
  const { refusal, source: lan, local, login } = access;
  const now = options.now ?? Date.now;
  const log = accessLogger({ options, now, peer: req.socket.remoteAddress });
  if (refusal !== null) {
    if (refusal.reason !== undefined) {
      log({ kind: 'refused', reason: refusal.reason, login });
    }
    return refusal.error === null
      ? sendError({ res, status: refusal.status })
      : sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  const route = routeRequest({ method: req.method, url: req.url });
  // Another device writes only as a paired device, and says so before asking for its session.
  const rule = local ? 'open' : remoteRule(route.kind);
  if (rule === 'forbidden') {
    log({ kind: 'refused', reason: 'remote write', login });
    return sendError({ res, status: 403 });
  }
  const findDevice = () =>
    deviceFor({ source: lan, login, cookie: req.headers.cookie, now: now() });
  const session = () => lan === null || findDevice() !== null;
  if (rule === 'session' && !session()) {
    log({ kind: 'refused', reason: 'no session', login });
    return sendJson({ res, status: 401, body: { error: 'Unauthorized' } });
  }
  const readRuns = () => readMaskedRuns({ options, device: !local });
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
    case 'followUps':
      return sendJson({
        res,
        status: 200,
        body: { followUps: await (options.readFollowUps?.() ?? []) },
      });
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
              check: async () =>
                session() &&
                (login === null || (await isStillAllowed({ remote: options.remote, login }))),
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
        csrfToken: local ? csrfToken : pageCsrf({ device: findDevice(), csrfToken }),
      });
    case 'action': {
      const { runsDir, controlDir, logsDir, publishRun, openFix } = options;
      const deps = createActionDeps({ runsDir, controlDir, logsDir, publishRun, openFix });
      const device = local ? null : findDevice();
      const record = (entry: DeviceAction) =>
        lan !== null && recordDeviceAction({ files: lan.devices, entry });
      const info = { headers: req.headers, route, port, csrfToken, device };
      const context = writeContext(info, { deps, now, record });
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
      return serveDeviceRoute({
        req,
        res,
        route,
        context: { lan, port, csrfToken, now, login, log },
      });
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
  if (options.remote && options.lan) {
    throw new Error(
      '--remote and --lan can not go together: remote access listens on loopback only',
    );
  }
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
