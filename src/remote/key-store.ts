import { KEYS_MIN_REFETCH_MS, KEYS_TTL_MS } from './constants.ts';

export type Jwk = JsonWebKey & { readonly kid: string };

export interface KeyStore {
  readonly find: (kid: string) => Promise<Jwk | null>;
}

interface Cache {
  keys: readonly Jwk[];
  fetchedAt: number;
  loading: Promise<void> | null;
}

// The one place that holds state: the signing keys fetched last, kept so a request needs no fetch.
export const createKeyStore = ({
  load,
  now,
}: {
  load: () => Promise<readonly Jwk[]>;
  now: () => number;
}): KeyStore => {
  const cache: Cache = { keys: [], fetchedAt: Number.NEGATIVE_INFINITY, loading: null };
  const known = (kid: string) => cache.keys.find((key) => key.kid === kid) ?? null;
  const refresh = () => {
    cache.fetchedAt = now();
    cache.loading = load()
      .then((keys) => {
        cache.keys = keys;
      })
      .catch(() => undefined)
      .finally(() => {
        cache.loading = null;
      });
    return cache.loading;
  };
  return {
    find: async (kid) => {
      const age = now() - cache.fetchedAt;
      const fresh = age < KEYS_TTL_MS;
      const found = known(kid);
      if (found !== null && fresh) {
        return found;
      }
      // An unknown kid means a rotation, or a forged token: refetch, but not on every request.
      if (cache.loading === null && age >= KEYS_MIN_REFETCH_MS) {
        void refresh();
      }
      await cache.loading;
      return known(kid);
    },
  };
};
