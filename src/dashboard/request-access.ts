import type { IncomingHttpHeaders } from 'node:http';
import type { AccessReason } from '#/access-log';
import { checkSession, type DeviceFiles } from '#/devices';
import { ALLOWED_HOSTNAMES } from './constants.ts';
import { gateRemote, remoteSession, type RemoteAccess } from './remote-gate.ts';
import { isLocal } from './remote-access.ts';
import { isAllowedHost } from './route.ts';

export interface DeviceSource {
  readonly hostnames: readonly string[];
  readonly devices: DeviceFiles;
}

export interface RequestAccess {
  // Why the request goes no further, or null. An error of null is a bare 403.
  readonly refusal: {
    readonly status: number;
    readonly error: string | null;
    readonly reason?: AccessReason;
  } | null;
  // Where device sessions live, for the LAN or for a tunnel; null when only this machine reads.
  readonly source: DeviceSource | null;
  // This machine's own request, which needs no session.
  readonly local: boolean;
  // The identity a tunnel verified, when the request came through one, even if it was then refused.
  readonly login: string | null;
}

// Who is asking: this machine, a LAN device, a verified identity behind a tunnel, or nobody.
export const requestAccess = async ({
  headers,
  method,
  remoteAddress,
  port,
  options,
}: {
  headers: IncomingHttpHeaders;
  method: string | undefined;
  remoteAddress: string | undefined;
  port: number;
  options: { readonly lan?: DeviceSource | null; readonly remote?: RemoteAccess | null };
}): Promise<RequestAccess> => {
  const { remote = null, lan = null } = options;
  if (remote !== null) {
    const gate = await gateRemote({ headers, method, remoteAddress, port, remote });
    const source = { hostnames: ALLOWED_HOSTNAMES, devices: remote.devices };
    if (gate.kind === 'refused') {
      const error = gate.status === 401 ? 'Unauthorized' : 'Forbidden';
      const { status, reason } = gate;
      return {
        refusal: { status, error, reason },
        source,
        local: false,
        login: gate.login ?? null,
      };
    }
    const login = gate.kind === 'remote' ? gate.login : null;
    return { refusal: null, source, local: gate.kind === 'local', login };
  }
  if (!isAllowedHost({ host: headers.host, port, hostnames: lan?.hostnames })) {
    return { refusal: { status: 403, error: null }, source: lan, local: false, login: null };
  }
  const local = lan === null || isLocal({ remoteAddress, host: headers.host, port });
  return { refusal: null, source: lan, local, login: null };
};

// A tunnel's session must be one made through a tunnel, for this identity.
export const deviceFor = ({
  source,
  login,
  cookie,
  now,
}: {
  source: DeviceSource | null;
  login: string | null;
  cookie: string | undefined;
  now: number;
}) => {
  if (source === null) {
    return null;
  }
  const files = source.devices;
  return login === null
    ? checkSession({ files, cookie, now })
    : remoteSession({ files, cookie, login, now });
};
