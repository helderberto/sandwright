import { z } from 'zod';
import type { CloudflareRemote } from '#/shared';
import { CLOUDFLARE_HEADER, KEYS_TIMEOUT_MS } from './constants.ts';
import { createKeyStore, type Jwk, type KeyStore } from './key-store.ts';
import type { Headers, IdentityCheck } from './types.ts';
import { parseJwt, verifyJwt } from './verify-jwt.ts';

type Fetch = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

const CERTS = z.object({
  keys: z.array(
    z.looseObject({ kid: z.string(), kty: z.literal('RSA'), n: z.string(), e: z.string() }),
  ),
});

const origin = (team: string) => `https://${team}.cloudflareaccess.com`;

// The team's signing keys, from the one address Cloudflare publishes them at.
export const loadCloudflareKeys =
  ({ team, fetcher }: { team: string; fetcher: Fetch }) =>
  async (): Promise<readonly Jwk[]> => {
    const response = await fetcher(`${origin(team)}/cdn-cgi/access/certs`, {
      signal: AbortSignal.timeout(KEYS_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Cloudflare answered ${response.status}`);
    }
    return CERTS.parse(await response.json()).keys;
  };

const header = (headers: Headers) => {
  const value = headers[CLOUDFLARE_HEADER];
  return typeof value === 'string' ? value : '';
};

// The email in a Cloudflare Access token that checks out, or null: no token, no match, no entry.
export const createCloudflareIdentity = ({
  remote,
  store,
  now,
}: {
  remote: Pick<CloudflareRemote, 'team' | 'audience'>;
  store: KeyStore;
  now: () => number;
}): IdentityCheck => {
  return async ({ headers }) => {
    const jwt = parseJwt(header(headers));
    const jwk = jwt === null ? null : await store.find(jwt.kid);
    if (jwt === null || jwk === null) {
      return null;
    }
    const verdict = verifyJwt({
      jwt,
      jwk,
      issuer: origin(remote.team),
      audience: remote.audience,
      now: now(),
    });
    return verdict.ok ? verdict.login : null;
  };
};

export const cloudflareIdentity = ({
  remote,
  fetcher = fetch,
  now = Date.now,
}: {
  remote: CloudflareRemote;
  fetcher?: Fetch;
  now?: () => number;
}) =>
  createCloudflareIdentity({
    remote,
    now,
    store: createKeyStore({ load: loadCloudflareKeys({ team: remote.team, fetcher }), now }),
  });
