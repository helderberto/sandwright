import { readdir } from 'node:fs/promises';
import { it } from '#/test-support';
import type { PreflightResult } from './preflight.ts';
import {
  cachedPreflight,
  FAILURE_TTL_MS,
  sharedPreflight,
  type PreflightKey,
} from './shared-preflight.ts';

const key: PreflightKey = { repo: '/w/corpore', sha: 'abcdef123456', checks: ['npm test'] };
const passed: PreflightResult = { passed: true };
const failed: PreflightResult = {
  passed: false,
  failure: { command: 'npm test', output: 'boom' },
  logPath: '/logs/p.log',
};

const shared = (
  dir: string,
  extra: Partial<Parameters<typeof sharedPreflight>[0]['shared']> = {},
) => ({
  dir,
  log: vi.fn(),
  signal: new AbortController().signal,
  pollMs: 5,
  ...extra,
});

describe('sharedPreflight', () => {
  it('reuses a pass for the same repo, sha and checks, and says so', async ({ tempDir }) => {
    const run = vi.fn(async () => passed);
    const first = shared(tempDir);
    const second = shared(tempDir);

    await sharedPreflight({ shared: first, key, run });
    const result = await sharedPreflight({ shared: second, key, run });

    expect(result).toEqual(passed);
    expect(run).toHaveBeenCalledOnce();
    expect(second.log).toHaveBeenCalledWith(expect.stringContaining('reused'));
  });

  it('runs again for another sha or other checks', async ({ tempDir }) => {
    const run = vi.fn(async () => passed);

    await sharedPreflight({ shared: shared(tempDir), key, run });
    await sharedPreflight({ shared: shared(tempDir), key: { ...key, sha: 'other' }, run });
    await sharedPreflight({
      shared: shared(tempDir),
      key: { ...key, checks: ['npm run lint'] },
      run,
    });

    expect(run).toHaveBeenCalledTimes(3);
  });

  it('waits for the preflight in flight and reuses its result', async ({ tempDir }) => {
    let finish = () => {};
    const slow = vi.fn(
      () =>
        new Promise<PreflightResult>((resolve) => {
          finish = () => resolve(passed);
        }),
    );
    const other = vi.fn(async () => passed);

    const first = sharedPreflight({ shared: shared(tempDir), key, run: slow });
    await vi.waitFor(() => expect(slow).toHaveBeenCalled());
    const second = sharedPreflight({ shared: shared(tempDir), key, run: other });
    finish();

    await expect(Promise.all([first, second])).resolves.toEqual([passed, passed]);
    expect(other).not.toHaveBeenCalled();
  });

  it('takes over from a lock whose process is dead', async ({ tempDir }) => {
    const stuck = vi.fn(() => new Promise<PreflightResult>(() => {}));
    void sharedPreflight({ shared: shared(tempDir), key, run: stuck });
    await vi.waitFor(() => expect(stuck).toHaveBeenCalled());
    const run = vi.fn(async () => passed);

    await sharedPreflight({ shared: shared(tempDir, { alive: () => false }), key, run });

    expect(run).toHaveBeenCalledOnce();
  });

  it('reuses a failure for a while, then runs again', async ({ tempDir }) => {
    const run = vi.fn(async () => failed);
    let clock = 1_000;
    const at = () => clock;

    await sharedPreflight({ shared: shared(tempDir, { now: at }), key, run });
    clock += FAILURE_TTL_MS - 1;
    const reused = await sharedPreflight({ shared: shared(tempDir, { now: at }), key, run });
    clock += 2;
    await sharedPreflight({ shared: shared(tempDir, { now: at }), key, run });

    expect(reused).toEqual(failed);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('records nothing for a stopped preflight', async ({ tempDir }) => {
    const controller = new AbortController();
    const run = vi.fn(async () => {
      controller.abort();
      return failed;
    });
    const again = vi.fn(async () => passed);

    await sharedPreflight({ shared: shared(tempDir, { signal: controller.signal }), key, run });
    await sharedPreflight({ shared: shared(tempDir), key, run: again });

    expect(again).toHaveBeenCalledOnce();
  });

  it('ends a wait on the lock at once when stopped, without running the checks', async ({
    tempDir,
  }) => {
    const stuck = vi.fn(() => new Promise<PreflightResult>(() => {}));
    void sharedPreflight({ shared: shared(tempDir), key, run: stuck });
    await vi.waitFor(() => expect(stuck).toHaveBeenCalled());
    const controller = new AbortController();
    const run = vi.fn(async () => passed);
    const waiting = sharedPreflight({
      shared: shared(tempDir, { signal: controller.signal, pollMs: 60_000 }),
      key,
      run,
    });

    controller.abort(new Error('Stopped with Ctrl-C'));

    await expect(waiting).resolves.toEqual({ passed: false, aborted: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('ends at once when already stopped, without running the checks', async ({ tempDir }) => {
    const controller = new AbortController();
    controller.abort(new Error('Stopped'));
    const run = vi.fn(async () => passed);

    const result = await sharedPreflight({
      shared: shared(tempDir, { signal: controller.signal }),
      key,
      run,
    });

    expect(result).toEqual({ passed: false, aborted: true });
    expect(run).not.toHaveBeenCalled();
  });

  it('frees the lock of a preflight stopped while it runs, and stores no result', async ({
    tempDir,
  }) => {
    const controller = new AbortController();
    const run = vi.fn(async () => {
      controller.abort(new Error('Stopped'));
      return failed;
    });
    const next = vi.fn(async () => passed);

    await sharedPreflight({ shared: shared(tempDir, { signal: controller.signal }), key, run });
    const result = await sharedPreflight({ shared: shared(tempDir), key, run: next });

    expect(result).toEqual(passed);
    expect(next).toHaveBeenCalledOnce();
    expect(await readdir(tempDir)).toEqual([expect.stringMatching(/\.json$/)]);
  });
});

describe('cachedPreflight', () => {
  it('reads a stored pass without running anything', async ({ tempDir }) => {
    await sharedPreflight({ shared: shared(tempDir), key, run: async () => passed });

    expect(await cachedPreflight({ dir: tempDir, key })).toEqual(passed);
  });

  it('is null when nothing is stored for the key', async ({ tempDir }) => {
    expect(await cachedPreflight({ dir: tempDir, key })).toBeNull();
  });

  it('is null for a failure past its time to live', async ({ tempDir }) => {
    await sharedPreflight({ shared: shared(tempDir), key, run: async () => failed });

    expect(
      await cachedPreflight({ dir: tempDir, key, now: () => Date.now() + FAILURE_TTL_MS + 1 }),
    ).toBeNull();
  });
});
