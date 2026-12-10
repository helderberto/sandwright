import type { IncomingMessage, ServerResponse } from 'node:http';
import type { DeviceFiles } from '#/devices';
import type { DeviceRoute } from './device-route.ts';
import type { LogAccess } from './log-access.ts';
import { sendJson } from './respond.ts';
import { serveDevices, serveOpenPairing, servePair, serveRevoke } from './serve-devices.ts';
import { guardWrite } from './write-guard.ts';

export interface DeviceRouteContext {
  readonly lan: { readonly hostnames: readonly string[]; readonly devices: DeviceFiles } | null;
  readonly port: number;
  readonly csrfToken: string;
  readonly now: () => number;
  // The identity a tunnel verified, when the request came through one.
  readonly login: string | null;
  readonly log: LogAccess;
}

const LAN_ONLY = 'Start the dashboard with --lan to pair a device.';

// Pairing is the phone's; opening a window and revoking are writes, behind the write guard.
export const serveDeviceRoute = ({
  req,
  res,
  route,
  context: { lan, port, csrfToken, now, login, log },
}: {
  req: IncomingMessage;
  res: ServerResponse;
  route: DeviceRoute;
  context: DeviceRouteContext;
}) => {
  if (lan === null) {
    return route.kind === 'devices'
      ? sendJson({ res, status: 200, body: { lan: false, devices: [] } })
      : sendJson({ res, status: 409, body: { error: LAN_ONLY } });
  }
  const context = {
    files: lan.devices,
    hostnames: lan.hostnames,
    port,
    now,
    log,
    ...(login === null ? {} : { login }),
  };
  if (route.kind === 'pair') {
    return servePair({ req, res, context });
  }
  if (route.kind === 'devices') {
    return serveDevices({ res, context });
  }
  const refusal = guardWrite({ headers: req.headers, port, csrfToken, lan: false });
  if (refusal !== null) {
    return sendJson({ res, status: refusal.status, body: { error: refusal.error } });
  }
  return route.kind === 'openPairing'
    ? serveOpenPairing({ res, context })
    : serveRevoke({ res, context, id: route.id });
};
