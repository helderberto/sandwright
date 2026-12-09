import { budgetSpent, projectStatuses } from './project-statuses.ts';

const project = (repo: string) => ({ repo, dailyBudgetMs: null, parallel: null });

const watch = (repo: string, nextCheckAt: string | null = null) => ({
  repo,
  nextCheckAt,
  dailyBudgetMs: null,
});

describe('projectStatuses', () => {
  it('reads each project as watching, paused or not watching', () => {
    expect(
      projectStatuses({
        projects: [project('/a'), project('/b'), project('/c')],
        watches: [watch('/a'), watch('/b')],
        paused: ['/b'],
      }).map(({ repo, state }) => [repo, state]),
    ).toEqual([
      ['/a', 'watching'],
      ['/b', 'paused'],
      ['/c', 'not watching'],
    ]);
  });

  it('reads a watch waiting for the next day as its budget spent', () => {
    const midnight = new Date(2026, 11, 9).toISOString();

    expect(
      projectStatuses({
        projects: [{ repo: '/a', dailyBudgetMs: 60_000, parallel: 2 }],
        watches: [{ repo: '/a', nextCheckAt: midnight, dailyBudgetMs: 60_000 }],
        paused: [],
      }),
    ).toEqual([{ repo: '/a', state: 'budget spent', dailyBudgetMs: 60_000, parallel: 2 }]);
  });
});

describe('projectStatuses health issue', () => {
  it('names the factory-health issue that holds a paused project', () => {
    expect(
      projectStatuses({
        projects: [project('/a'), project('/b')],
        watches: [watch('/a'), watch('/b')],
        paused: ['/b'],
        issues: [{ repo: '/b', issue: 77 }],
      }).map(({ repo, healthIssue }) => [repo, healthIssue]),
    ).toEqual([
      ['/a', undefined],
      ['/b', 77],
    ]);
  });
});

describe('budgetSpent', () => {
  it('is a daily budget with the next check at local midnight', () => {
    const midnight = new Date(2026, 11, 9).toISOString();
    const later = new Date(2026, 11, 8, 14, 5).toISOString();

    expect(budgetSpent({ repo: '/a', nextCheckAt: midnight, dailyBudgetMs: 1 })).toBe(true);
    expect(budgetSpent({ repo: '/a', nextCheckAt: later, dailyBudgetMs: 1 })).toBe(false);
    expect(budgetSpent({ repo: '/a', nextCheckAt: midnight, dailyBudgetMs: null })).toBe(false);
    expect(budgetSpent({ repo: '/a', nextCheckAt: null, dailyBudgetMs: 1 })).toBe(false);
  });
});
