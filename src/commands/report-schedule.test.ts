import { startReportSchedule } from './report-schedule.ts';

describe('startReportSchedule', () => {
  it('checks at once, then every interval, until stopped', () => {
    vi.useFakeTimers();
    const tick = vi.fn(async () => {});

    const stop = startReportSchedule({ tick, intervalMs: 60_000 });
    vi.advanceTimersByTime(120_000);
    stop();
    vi.advanceTimersByTime(120_000);

    expect(tick).toHaveBeenCalledTimes(3);
  });

  it('keeps ticking after a tick fails', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const tick = vi.fn(async () => {
      throw new Error('gh down');
    });

    const stop = startReportSchedule({ tick, intervalMs: 60_000 });
    await vi.advanceTimersByTimeAsync(60_000);
    stop();

    expect(tick).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledWith('Morning report: gh down');
  });
});
