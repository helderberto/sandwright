import { join } from 'node:path';
import { it } from '#/test-support';
import { readPause, recordPause } from './pause-file.ts';
import { waitForResume } from './wait-for-resume.ts';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const MINUTE = 60_000;

const settled = (promise: Promise<void>) => {
  const state = { done: false };
  void promise.then(
    () => {
      state.done = true;
    },
    () => undefined,
  );
  return state;
};

describe('waitForResume', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: NOW });
  });

  it('goes at once without a pause', async ({ tempDir }) => {
    await expect(
      waitForResume({
        gate: { path: join(tempDir, 'claude.json') },
        signal: new AbortController().signal,
      }),
    ).resolves.toBeUndefined();
  });

  it('holds until the reset time', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    await recordPause({ path, resetAt: '2026-12-07T18:00:00.000Z', now: NOW });

    const wait = settled(waitForResume({ gate: { path }, signal: new AbortController().signal }));
    await vi.advanceTimersByTimeAsync(179 * MINUTE);
    expect(wait.done).toBe(false);
    await vi.advanceTimersByTimeAsync(MINUTE);
    await vi.waitFor(() => expect(wait.done).toBe(true));
  });

  it('lets one waiter try again after 15 minutes without a reset time', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    await recordPause({ path, resetAt: null, now: NOW });
    const stop = new AbortController();

    const promises = [
      waitForResume({ gate: { path }, signal: stop.signal }),
      waitForResume({ gate: { path }, signal: stop.signal }),
    ];
    const waits = promises.map(settled);
    await vi.advanceTimersByTimeAsync(16 * MINUTE);
    await vi.waitFor(() => expect(waits.filter(({ done }) => done)).toHaveLength(1));

    expect(waits.filter(({ done }) => done)).toHaveLength(1);
    await expect(readPause(path)).resolves.toMatchObject({ until: expect.any(String) });
    // The other waiter must stop before the fixture removes its folder.
    stop.abort(new Error('Test over'));
    const outcomes = await Promise.allSettled(promises);
    expect(outcomes.map(({ status }) => status).toSorted()).toEqual(['fulfilled', 'rejected']);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stops waiting when the signal aborts', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    await recordPause({ path, resetAt: '2026-12-07T18:00:00.000Z', now: NOW });
    const stop = new AbortController();

    const wait = waitForResume({ gate: { path }, signal: stop.signal });
    await vi.advanceTimersByTimeAsync(MINUTE);
    stop.abort(new Error('Stopped with sandwright stop'));

    await expect(wait).rejects.toThrow('Stopped with sandwright stop');
  });
});
