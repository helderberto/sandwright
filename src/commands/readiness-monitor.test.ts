import type { Readiness } from '#/doctor';
import { startReadinessMonitor } from './readiness-monitor.ts';

const monitors: Array<() => void> = [];

const start = (read: () => Promise<Readiness>) => {
  const monitor = startReadinessMonitor({ read, settle: async () => {} });
  monitors.push(monitor.stop);
  return monitor;
};

const passing: Readiness = { ok: true, checks: [{ name: 'gh', ok: true, reason: 'signed in' }] };

describe('startReadinessMonitor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    monitors.splice(0).forEach((stop) => stop());
  });

  it('answers not ready until the first poll completes', async () => {
    const read = vi.fn(async () => passing);
    const monitor = start(read);

    expect(monitor.latest().ok).toBe(false);

    await vi.advanceTimersByTimeAsync(0);

    expect(monitor.latest()).toEqual(passing);
  });

  it('computes once per interval however often it is asked', async () => {
    const read = vi.fn(async () => passing);
    const monitor = start(read);
    await vi.advanceTimersByTimeAsync(0);

    Array.from({ length: 100 }, () => monitor.latest());
    expect(read).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(60_000);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('keeps the last result when a poll fails', async () => {
    const read = vi
      .fn<() => Promise<Readiness>>()
      .mockResolvedValueOnce(passing)
      .mockRejectedValueOnce(new Error('boom'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const monitor = start(read);
    await vi.advanceTimersByTimeAsync(60_000);

    expect(monitor.latest()).toEqual(passing);
  });
});
