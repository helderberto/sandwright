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
  it('keeps the report first, then sends it to every channel', async () => {
    const order: string[] = [];
    const keep = vi.fn(async () => {
      order.push('keep');
    });
    const channel = vi.fn(async () => {
      order.push('channel');
    });

    await deliverReport({ report, keep, channels: [channel, channel] });

    expect(order).toEqual(['keep', 'channel', 'channel']);
    expect(channel).toHaveBeenCalledWith(report);
  });

  it('sends the other channels when one fails', async () => {
    const failing = vi.fn(async () => {
      throw new Error('offline');
    });
    const working = vi.fn(async () => {});

    await deliverReport({ report, keep: async () => {}, channels: [failing, working] });

    expect(working).toHaveBeenCalledOnce();
  });

  it('still sends when keeping fails', async () => {
    const channel = vi.fn(async () => {});

    await deliverReport({
      report,
      keep: async () => {
        throw new Error('disk full');
      },
      channels: [channel],
    });

    expect(channel).toHaveBeenCalledOnce();
  });
});
