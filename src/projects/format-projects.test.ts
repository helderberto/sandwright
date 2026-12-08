import { formatProjects } from './format-projects.ts';

describe('formatProjects', () => {
  it('prints each project with its state, budget and parallel runs', () => {
    expect(
      formatProjects([
        { repo: '/me/app', state: 'watching', dailyBudgetMs: 6 * 60 * 60 * 1000, parallel: 2 },
        { repo: '/me/api', state: 'paused', dailyBudgetMs: null, parallel: null },
      ]),
    ).toBe(
      ['watching      /me/app  daily budget 6h  parallel 2', 'paused        /me/api'].join('\n'),
    );
  });

  it('says how to add one when none are listed', () => {
    expect(formatProjects([])).toBe('No projects to watch. Add one: sandwright watch add <path>');
  });
});
