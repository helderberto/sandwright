import { formatSummary } from './format-summary.ts';

describe('formatSummary', () => {
  it('prints one line per run with branch and commit count, or the error', () => {
    const lines = formatSummary([
      {
        job: { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null },
        outcome: { commits: 3, completed: true },
      },
      {
        job: { brief: '/w/b.md', branch: 'sandwright/b-s1', issue: null },
        outcome: { commits: 1, completed: false },
      },
      {
        job: { brief: '/w/c.md', branch: 'sandwright/c-s1', issue: null },
        outcome: new Error('agent crashed'),
      },
    ]);

    expect(lines).toEqual([
      'done        a.md  sandwright/a-s1  3 commits',
      'incomplete  b.md  sandwright/b-s1  1 commit',
      'failed      c.md  sandwright/c-s1  agent crashed',
    ]);
  });

  it('says the budget ran out when the batch timed out', () => {
    const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');

    const [line] = formatSummary([
      { job: { brief: '/w/c.md', branch: 'sandwright/c-s1', issue: null }, outcome: timeout },
    ]);

    expect(line).toBe('failed      c.md  sandwright/c-s1  budget exceeded');
  });

  it('names an issue run by its number and links its pull request', () => {
    const job = {
      brief: '/p.md',
      branch: 'sandwright/670-sort-s1',
      issue: { number: 670, title: 'Sort' },
    };

    expect(
      formatSummary([
        { job, outcome: { commits: 2, completed: true }, pr: 'https://github.com/me/app/pull/9' },
      ]),
    ).toEqual([
      'done        #670  sandwright/670-sort-s1  2 commits  https://github.com/me/app/pull/9',
    ]);
  });

  it('says why a finished issue run was not published', () => {
    const job = {
      brief: '/p.md',
      branch: 'sandwright/670-sort-s1',
      issue: { number: 670, title: 'Sort' },
    };

    const [line] = formatSummary([
      { job, outcome: { commits: 2, completed: true }, pr: new Error('git push failed: denied') },
    ]);

    expect(line).toBe(
      'done        #670  sandwright/670-sort-s1  2 commits  not published: git push failed: denied',
    );
  });

  it('says a run merged, or why it did not', () => {
    const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

    expect(
      formatSummary([
        { job, outcome: { commits: 1, completed: true }, merge: 'merged into main' },
        { job, outcome: { commits: 1, completed: true }, merge: new Error('it conflicts') },
      ]),
    ).toEqual([
      'done        a.md  sandwright/a-s1  1 commit  merged into main',
      'done        a.md  sandwright/a-s1  1 commit  not merged: it conflicts',
    ]);
  });

  it('names the check still failing when a run ran out of passes', () => {
    const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

    const [line] = formatSummary([
      { job, outcome: { commits: 2, completed: false, failedCheck: 'npm test' } },
    ]);

    expect(line).toBe(
      'incomplete  a.md  sandwright/a-s1  2 commits, check still failing: npm test',
    );
  });
});
