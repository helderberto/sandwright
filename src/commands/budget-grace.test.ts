import { budgetGrace } from './budget-grace.ts';

describe('budgetGrace', () => {
  it('aborts as over budget once the grace after the budget ends', async () => {
    vi.useFakeTimers();
    const budget = new AbortController();
    const grace = budgetGrace({ budget: budget.signal, ms: 1000 });
    budget.abort();
    await vi.advanceTimersByTimeAsync(999);
    expect(grace.signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(grace.signal.reason).toMatchObject({ name: 'TimeoutError' });
  });

  it('starts the grace at once for a budget already out', async () => {
    vi.useFakeTimers();
    const grace = budgetGrace({ budget: AbortSignal.abort(), ms: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    expect(grace.signal.aborted).toBe(true);
  });

  it('leaves no timer once cleared', () => {
    vi.useFakeTimers();
    const budget = new AbortController();
    const grace = budgetGrace({ budget: budget.signal, ms: 1000 });
    budget.abort();
    grace.clear();
    expect(vi.getTimerCount()).toBe(0);
    expect(grace.signal.aborted).toBe(false);
  });

  it('never aborts without a budget', () => {
    expect(budgetGrace({ budget: undefined, ms: 1000 }).signal.aborted).toBe(false);
  });
});
