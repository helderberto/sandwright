import { makeRun } from '@/test-support/make-run';

import { budgetLeft, formatTokens, worktreePath } from './run-facts';

describe('worktreePath', () => {
  it('is where Sandcastle puts the branch, under the repo', () => {
    expect(worktreePath(makeRun())).toBe(
      '/Users/me/code/my-app/.sandcastle/worktrees/sandwright-dark-mode-20260110-1000',
    );
  });
});

describe('budgetLeft', () => {
  const batch = {
    position: 1,
    size: 2,
    merge: true,
    budgetEndsAt: '2026-01-10T11:00:00.000Z',
    budget: null,
  };
  const now = Date.parse('2026-01-10T10:30:00.000Z');

  it('counts down to the end of the budget', () => {
    expect(budgetLeft({ batch, now })).toBe(30 * 60 * 1000);
  });

  it('stops at zero', () => {
    expect(budgetLeft({ batch, now: now + 60 * 60 * 1000 })).toBe(0);
  });

  it('is null without a budget', () => {
    expect(budgetLeft({ batch: { ...batch, budgetEndsAt: null }, now })).toBeNull();
  });
});

describe('formatTokens', () => {
  it.each([
    [950, '950'],
    [12_345, '12.3k'],
    [2_500_000, '2.5M'],
  ])('shortens %d to %s', (count, text) => {
    expect(formatTokens(count)).toBe(text);
  });
});
