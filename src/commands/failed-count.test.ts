import { NotStartedError } from '#/shared';
import { failedCount } from './failed-count.ts';

const job = { brief: '/p.md', branch: 'sandwright/p-s1', issue: null };

describe('failedCount', () => {
  it('counts runs that failed or were not published', () => {
    expect(
      failedCount([
        { job, outcome: { commits: 1, completed: true }, pr: 'https://github.com/me/app/pull/9' },
        { job, outcome: new Error('crashed') },
        { job, outcome: { commits: 1, completed: true }, pr: new Error('denied') },
        { job, outcome: { commits: 0, completed: false } },
      ]),
    ).toBe(2);
  });

  it('leaves out runs the budget never started', () => {
    expect(failedCount([{ job, outcome: new NotStartedError() }])).toBe(0);
  });
});
