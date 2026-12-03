import { runPool } from './run-pool.ts';

describe('runPool', () => {
  it('never runs more than the limit at once and keeps input order', async () => {
    let active = 0;
    let peak = 0;
    const worker = async (n: number) => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5 - n));
      active -= 1;
      return n * 10;
    };

    const results = await runPool({ items: [1, 2, 3, 4], limit: 2 }, worker);

    expect(peak).toBe(2);
    expect(results).toEqual([10, 20, 30, 40]);
  });

  it('keeps going when one worker throws', async () => {
    const worker = async (n: number) => {
      if (n === 1) {
        throw new Error('boom');
      }
      return n;
    };

    await expect(runPool({ items: [1, 2], limit: 1 }, worker)).resolves.toEqual([
      expect.objectContaining({ message: 'boom' }),
      2,
    ]);
  });
});

describe('runPool scheduling', () => {
  it('starts the next item as soon as any lane frees up', async () => {
    const started: string[] = [];
    const delays = { slow: 40, fast: 5, queued: 5 } as const;
    const worker = async (name: keyof typeof delays) => {
      started.push(name);
      await new Promise((resolve) => setTimeout(resolve, delays[name]));
      return name;
    };

    const pending = runPool({ items: ['slow', 'fast', 'queued'] as const, limit: 2 }, worker);
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(started).toEqual(['slow', 'fast', 'queued']);
    await expect(pending).resolves.toEqual(['slow', 'fast', 'queued']);
  });
});
