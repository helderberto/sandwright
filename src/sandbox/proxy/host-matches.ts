import { isIP } from 'node:net';

const WILDCARD = '*.';

export const normalizeHost = (host: string) =>
  host
    .toLowerCase()
    .replace(/^\[(.*)\]$/, '$1')
    .replace(/\.$/, '');

// An exact host, or a `*.domain` pattern: its subdomains at any depth, never the bare domain.
export const hostMatches = ({ pattern, host }: { pattern: string; host: string }) => {
  const [want, got] = [normalizeHost(pattern), normalizeHost(host)];
  if (!want.startsWith(WILDCARD)) {
    return want === got;
  }
  const suffix = want.slice(1);
  return isIP(got) === 0 && got.endsWith(suffix) && got.length > suffix.length;
};

export const isAllowed = ({ allow, host }: { allow: readonly string[]; host: string }) =>
  allow.some((pattern) => hostMatches({ pattern, host }));
