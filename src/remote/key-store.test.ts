import { KEYS_MIN_REFETCH_MS, KEYS_TTL_MS } from './constants.ts';
import { createKeyStore, type Jwk } from './key-store.ts';

const jwk = (kid: string): Jwk => ({ kid, kty: 'RSA', n: 'n', e: 'AQAB' });

const setup = (batches: readonly (readonly Jwk[] | Error)[]) => {
  const clock = { at: 1_000_000 };
  const calls = { count: 0 };
  const load = vi.fn(async () => {
    const next = batches[Math.min(calls.count, batches.length - 1)];
    calls.count += 1;
    if (next instanceof Error || next === undefined) {
      throw new Error('down');
    }
    return next;
  });
  return { clock, load, store: createKeyStore({ load, now: () => clock.at }) };
};

describe('createKeyStore', () => {
  it('fetches once and serves a known kid from the cache', async () => {
    const { store, load } = setup([[jwk('a')]]);

    await store.find('a');
    await expect(store.find('a')).resolves.toMatchObject({ kid: 'a' });

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('refetches on an unknown kid, so a rotation is picked up', async () => {
    const { store, clock, load } = setup([[jwk('a')], [jwk('a'), jwk('b')]]);
    await store.find('a');
    clock.at += KEYS_MIN_REFETCH_MS;

    await expect(store.find('b')).resolves.toMatchObject({ kid: 'b' });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('does not refetch for forged kids more often than the minimum', async () => {
    const { store, load } = setup([[jwk('a')]]);
    await store.find('a');

    await expect(store.find('forged')).resolves.toBeNull();
    await expect(store.find('forged-2')).resolves.toBeNull();

    expect(load).toHaveBeenCalledTimes(1);
  });

  it('refetches when the cache is older than its lifetime', async () => {
    const { store, clock, load } = setup([[jwk('a')], [jwk('c')]]);
    await store.find('a');
    clock.at += KEYS_TTL_MS;

    await expect(store.find('a')).resolves.toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('finds nothing when the keys can not be fetched', async () => {
    const { store } = setup([new Error('down')]);

    await expect(store.find('a')).resolves.toBeNull();
  });

  it('shares one fetch between simultaneous requests', async () => {
    const { store, load } = setup([[jwk('a')]]);

    await Promise.all([store.find('a'), store.find('a'), store.find('a')]);

    expect(load).toHaveBeenCalledTimes(1);
  });
});
