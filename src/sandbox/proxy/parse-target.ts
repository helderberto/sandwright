import { isIP } from 'node:net';
import { normalizeHost } from './host-matches.ts';

export interface Target {
  readonly host: string;
  readonly port: number;
}

const HOSTNAME = /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?$/;
const MAX_HOST = 253;

const validHost = (host: string) =>
  host.length > 0 && host.length <= MAX_HOST && (isIP(host) !== 0 || HOSTNAME.test(host));

const validPort = (port: number) => Number.isInteger(port) && port >= 1 && port <= 65535;

// The `host:port` of a CONNECT. Null for anything else: userinfo, paths, spaces, odd bytes.
export const parseAuthority = (authority: string | undefined): Target | null => {
  const match = /^(\[[0-9a-f:.]+\]|[^:\s/@?#\\[\]]+):(\d{1,5})$/i.exec(authority ?? '');
  if (match === null) {
    return null;
  }
  const host = normalizeHost(match[1] ?? '');
  const port = Number(match[2]);
  return validHost(host) && validPort(port) ? { host, port } : null;
};

// The target of a plain-HTTP proxy request, whose URL is absolute. Null when it isn't safe to forward.
export const parseAbsoluteUrl = ({
  url,
  hostHeader,
}: {
  url: string | undefined;
  hostHeader: string | undefined;
}): (Target & { readonly path: string }) | null => {
  if (url === undefined || !/^http:\/\//i.test(url) || /[\s\\]/.test(url)) {
    return null;
  }
  const parsed = URL.parse(url);
  if (parsed === null || parsed.username !== '' || parsed.password !== '') {
    return null;
  }
  const target = parseAuthority(`${parsed.hostname}:${parsed.port === '' ? '80' : parsed.port}`);
  // A Host header that names another host would let a request pass the check, then reach elsewhere.
  const claimed = parseAuthority(
    hostHeader === undefined || /:\d+$|\]$/.test(hostHeader) ? hostHeader : `${hostHeader}:80`,
  );
  if (
    target === null ||
    claimed === null ||
    claimed.host !== target.host ||
    claimed.port !== target.port
  ) {
    return null;
  }
  return { ...target, path: `${parsed.pathname}${parsed.search}` };
};
