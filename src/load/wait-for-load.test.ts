import { waitForLoad } from './wait-for-load.ts';

const readings = (...loads: readonly number[]) => {
  const next = vi.fn<() => number>();
  loads.forEach((load) => next.mockReturnValueOnce(load));
  return next;
};

describe('waitForLoad', () => {
  it('goes on at once when the load is at or below the cap', async () => {
    const onWait = vi.fn(async () => {});
    await waitForLoad({
      gate: { maxLoad: 8, read: () => 8, intervalMs: 1 },
      signal: new AbortController().signal,
      onWait,
    });
    expect(onWait).not.toHaveBeenCalled();
  });

  it('holds while the load is above the cap, and releases when it drops', async () => {
    const read = readings(12.34, 9, 7);
    const onWait = vi.fn(async () => {});
    await waitForLoad({
      gate: { maxLoad: 8, read, intervalMs: 1 },
      signal: new AbortController().signal,
      onWait,
    });
    expect(read).toHaveBeenCalledTimes(3);
    expect(onWait).toHaveBeenCalledOnce();
    expect(onWait).toHaveBeenCalledWith('Waiting for the load to drop: 12.3, above 8');
  });

  it('stops waiting when stopped', async () => {
    const stop = new AbortController();
    const run = waitForLoad({
      gate: { maxLoad: 8, read: () => 99, intervalMs: 1 },
      signal: stop.signal,
    });
    stop.abort();
    await expect(run).resolves.toBeUndefined();
  });
});
