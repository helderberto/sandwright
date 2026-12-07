import { formatCost, runCost, totalCost } from './run-cost.ts';

describe('runCost', () => {
  it("sums the run's passes", () => {
    expect(runCost({ passes: [{ costUsd: 0.5 }, {}, { costUsd: 0.25 }] })).toBe(0.75);
  });

  it('is null when no pass has a cost', () => {
    expect(runCost({ passes: [{}, {}] })).toBeNull();
    expect(runCost({ passes: [] })).toBeNull();
  });
});

describe('totalCost', () => {
  it('sums the runs that have a cost', () => {
    const runs = [{ passes: [{ costUsd: 1 }] }, { passes: [] }, { passes: [{ costUsd: 0.5 }] }];

    expect(totalCost(runs)).toBe(1.5);
  });

  it('is null when no run has a cost', () => {
    expect(totalCost([{ passes: [] }])).toBeNull();
  });
});

describe('formatCost', () => {
  it('shows dollars and cents', () => {
    expect(formatCost(1.234)).toBe('$1.23');
  });

  it('shows a cost under a cent as such', () => {
    expect(formatCost(0.004)).toBe('<$0.01');
  });
});
