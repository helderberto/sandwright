import { deliverReport } from './deliver-report.ts';
import type { Report } from './types.ts';

const report: Report = {
  needsYou: [],
  merged: [],
  reverted: [],
  flaky: [],
  costUsd: null,
  firstTry: { merged: 0, firstTry: 0 },
};

describe('deliverReport', () => {
  it('sends the report to every channel', async () => {
    const channel = vi.fn(async () => {});

    await deliverReport({ report, channels: [channel, channel] });

    expect(channel).toHaveBeenCalledTimes(2);
    expect(channel).toHaveBeenCalledWith(report);
  });

  it('sends the other channels when one fails', async () => {
    const failing = vi.fn(async () => {
      throw new Error('offline');
    });
    const working = vi.fn(async () => {});

    await deliverReport({ report, channels: [failing, working] });

    expect(working).toHaveBeenCalledOnce();
  });
});
