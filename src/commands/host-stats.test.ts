import { hostStats } from './host-stats.ts';

describe('hostStats', () => {
  it('reads the load and the cores', () => {
    const stats = hostStats();

    expect(stats.cores).toBeGreaterThan(0);
    expect(stats.load).toBeGreaterThanOrEqual(0);
  });
});
