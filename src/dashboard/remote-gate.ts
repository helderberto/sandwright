import type { IncomingHttpHeaders } from 'node:http';
import { checkSession, type Device, type DeviceFiles } from '#/devices';
import { authenticate, type IdentityCheck } from '#/remote';
import type { AccessReason } from '#/access-log';
import type { RemoteConfig } from '#/shared';
import { isLocal } from './remote-access.ts';

// What --remote gives the server: who may in, how to tell, and where the sessions live.
export interface RemoteAccess {
  readonly config: Pick<RemoteConfig, 'hostname' | 'allow'>;
  // The allow list as the config holds it now, so a removed identity stops without a restart.
  readonly readAllow?: () => Promise<readonly string[]>;
  readonly check: IdentityCheck;
  // Which tunnel verifies the identity. Unset, no client address is read from a header.
  readonly provider?: RemoteConfig['provider'];
  readonly devices: DeviceFiles;
}

export type Gate =
  | { readonly kind: 'local' }
  | { readonly kind: 'remote'; readonly login: string }
  | {
      readonly kind: 'refused';
      readonly status: 401 | 403;
      readonly reason: Exclude<AccessReason, 'remote write' | 'no session'>;
      readonly login?: string;
    };

const forbidden = (reason: 'wrong host' | 'wrong origin'): Gate => ({
  kind: 'refused',
  status: 403,
  reason,
});

// Headers only a proxy adds. A request carrying one came through the tunnel, whatever its Host says.
const PROXY_HEADER = /^(cf-|x-forwarded-|x-real-ip$|forwarded$|via$|tailscale-)/;

const isProxied = (headers: IncomingHttpHeaders) =>
  Object.keys(headers).some((name) => PROXY_HEADER.test(name));

const READS = ['GET', 'HEAD'];

const allowList = async (remote: RemoteAccess) =>
  (await remote.readAllow?.()) ?? remote.config.allow;

// Whether the identity is on the list now: an open stream asks this to end when it is not.
export const isStillAllowed = async ({
  remote,
  login,
}: {
  remote: RemoteAccess | null | undefined;
  login: string;
}) => remote !== null && remote !== undefined && (await allowList(remote)).includes(login);

// Deny by default: a request is this machine's own, or a verified identity on the list, or refused.
export const gateRemote = async ({
  headers,
  method,
  remoteAddress,
  port,
  remote,
}: {
  headers: IncomingHttpHeaders;
  method: string | undefined;
  remoteAddress: string | undefined;
  port: number;
  remote: RemoteAccess;
}): Promise<Gate> => {
  const host = headers.host?.toLowerCase();
  if (isLocal({ remoteAddress, host, port }) && !isProxied(headers)) {
    return { kind: 'local' };
  }
  if (host !== remote.config.hostname) {
    return forbidden('wrong host');
  }
  if (!READS.includes(method ?? '') && headers.origin !== `https://${remote.config.hostname}`) {
    return forbidden('wrong origin');
  }
  const access = await authenticate({
    remote: { allow: await allowList(remote) },
    check: remote.check,
    request: { headers, remoteAddress },
  });
  return access.kind === 'allowed' ? { kind: 'remote', login: access.login } : access;
};

// A tunnel's session is one made through a tunnel, for this very identity: a LAN session won't do.
export const remoteSession = ({
  files,
  cookie,
  login,
  now,
}: {
  files: DeviceFiles;
  cookie: string | undefined;
  login: string;
  now: number;
}): Device | null => {
  const device = checkSession({ files, cookie, now });
  return device?.via === 'remote' && device.login === login ? device : null;
};

// A LAN or local request has no identity to lose; a tunnel's must stay on the list.
export const stillIn = async ({
  remote,
  login,
}: {
  remote: RemoteAccess | null | undefined;
  login: string | null;
}) => login === null || isStillAllowed({ remote, login });
