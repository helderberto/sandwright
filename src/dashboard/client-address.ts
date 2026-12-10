import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';
import { isIP } from 'node:net';
import type { RemoteConfig } from '#/shared';
import type { RemoteAccess } from './remote-gate.ts';

const MAX_IP_LENGTH = 45;
const IP_CHARS = /^[0-9a-fA-F:.]+$/;
const MAX_IDENTITY_LENGTH = 128;
const IDENTITY_CHARS = /^[\w.%+@-]+$/;

const cloudflareClient = (headers: IncomingHttpHeaders) => {
  const value = headers['cf-connecting-ip'];
  return typeof value === 'string' &&
    value.length <= MAX_IP_LENGTH &&
    IP_CHARS.test(value) &&
    isIP(value) !== 0
    ? value
    : undefined;
};

const tailscaleClient = (login: string) =>
  login.length <= MAX_IDENTITY_LENGTH && IDENTITY_CHARS.test(login) ? login : undefined;

// Who is calling behind a tunnel, where the socket is always loopback. It reads a header only
// once the request carried an identity the provider verified: any other request could forge it.
// Cloudflare names the client address. Tailscale Serve names the login, the one identity it has.
export const clientOf = ({
  provider,
  headers,
  login,
}: {
  provider: RemoteConfig['provider'] | undefined;
  headers: IncomingHttpHeaders;
  login: string | null;
}): string | undefined => {
  if (login === null) {
    return undefined;
  }
  if (provider === 'cloudflare-access') {
    return cloudflareClient(headers);
  }
  return provider === 'tailscale-serve' ? tailscaleClient(login) : undefined;
};

// The address a log line names: the verified client behind a tunnel, else the socket's peer.
export const peerOf = ({
  req,
  remote,
  login,
}: {
  req: Pick<IncomingMessage, 'headers' | 'socket'>;
  remote: Pick<RemoteAccess, 'provider'> | null | undefined;
  login: string | null;
}): string | undefined =>
  clientOf({ provider: remote?.provider, headers: req.headers, login }) ?? req.socket.remoteAddress;
