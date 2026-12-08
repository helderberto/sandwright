import { parseProjects } from './parse-projects.ts';

describe('parseProjects', () => {
  it('leaves the budget and parallel runs to the run defaults when unset', () => {
    expect(parseProjects([{ repo: '/me/app' }])).toEqual([
      { repo: '/me/app', dailyBudgetMs: null, parallel: null },
    ]);
  });

  it('names the entry that has no repo', () => {
    expect(() => parseProjects([{ repo: '/a' }, {}])).toThrow(
      'config.json: projects[1].repo must be a non-empty string',
    );
  });

  it('refuses a parallel of zero', () => {
    expect(() => parseProjects([{ repo: '/a', parallel: 0 }])).toThrow(
      'config.json: projects[0].parallel must be a whole number of 1 or more',
    );
  });
});
