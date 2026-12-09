import { NotStartedError } from '#/shared';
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

  it('names the agent that ran, when the report knows it', () => {
    const [line] = formatSummary([
      {
        job: { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null, agent: 'codex' },
        outcome: { commits: 3, completed: true },
      },
    ]);

    expect(line).toBe('done        a.md (codex)  sandwright/a-s1  3 commits');
  });

  it('lists runs the budget never started after the others, apart from stopped ones', () => {
    const lines = formatSummary([
      {
        job: { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null },
        outcome: new NotStartedError(),
      },
      {
        job: { brief: '/w/b.md', branch: 'sandwright/b-s1', issue: null },
        outcome: new DOMException('The operation was aborted due to timeout', 'TimeoutError'),
      },
    ]);

    expect(lines).toEqual([
      expect.stringContaining("failed      b.md  sandwright/b-s1  The batch's time budget ran out"),
      'not started  a.md  sandwright/a-s1  The budget ran out before it started. The next batch runs it',
    ]);
  });

  it('names the budget that ran out, and where it was set', () => {
    const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');

    const [line] = formatSummary(
      [{ job: { brief: '/w/c.md', branch: 'sandwright/c-s1', issue: null }, outcome: timeout }],
      { ms: 2 * 60 * 60 * 1000, source: 'flag' },
    );

    expect(line).toBe(
      "failed      c.md  sandwright/c-s1  The batch's time budget (2h, from --budget) ran out. Continue, to pick up from its branch",
    );
  });

  it('reads a known error as its cause and action', () => {
    const [line] = formatSummary([
      {
        job: { brief: '/w/c.md', branch: 'sandwright/c-s1', issue: null },
        outcome: new Error('Agent idle for 600 seconds. Increase the idleTimeoutSeconds option.'),
      },
    ]);

    expect(line).toBe(
      'failed      c.md  sandwright/c-s1  The agent went quiet for 10 minutes. Retry it; if the task needs long silent steps, raise idleTimeoutSeconds',
    );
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

  it('reads a held branch and a conflicting pull request as their causes', () => {
    const job = {
      brief: '/p.md',
      branch: 'sandwright/670-sort-s1',
      issue: { number: 670, title: 'Sort' },
    };

    expect(
      formatSummary([
        {
          job,
          outcome: { commits: 2, completed: true },
          pr: new Error('it changes .github/ci.yml: review the branch, then push it yourself'),
        },
        {
          job,
          outcome: { commits: 2, completed: true },
          pr: 'https://github.com/me/app/pull/9',
          merge: new Error("it doesn't merge cleanly into main: CONFLICT"),
        },
      ]),
    ).toEqual([
      'done        #670  sandwright/670-sort-s1  2 commits  not published: Held for your review. Read the branch, then push it yourself',
      'done        #670  sandwright/670-sort-s1  2 commits  https://github.com/me/app/pull/9  not merged: Its pull request conflicts with main. sandwright run --pr 9',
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

  it('says when the reviewer never approved', () => {
    const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

    const [line] = formatSummary([
      { job, outcome: { commits: 2, completed: false, reviewNotPassed: true } },
    ]);

    expect(line).toBe('incomplete  a.md  sandwright/a-s1  2 commits, review not passed');
  });

  it('says what a blocked run needs', () => {
    const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

    const [line] = formatSummary([
      { job, outcome: { commits: 1, completed: false, blocked: 'Needs a token.' } },
    ]);

    expect(line).toBe('blocked     a.md  sandwright/a-s1  1 commit, blocked: Needs a token.');
  });

  it("says whether the run's new tests failed without its change", () => {
    const job = { brief: '/w/a.md', branch: 'sandwright/a-s1', issue: null };

    const lines = formatSummary([
      { job, outcome: { commits: 2, completed: true, failFirst: { failed: 3, total: 4 } } },
      {
        job,
        outcome: {
          commits: 1,
          completed: false,
          failedCheck: 'new tests fail without the change',
          failFirst: { failed: 0, total: 1 },
        },
      },
    ]);

    expect(lines).toEqual([
      'done        a.md  sandwright/a-s1  2 commits, new tests fail without the change: yes (3 of 4 failed on the default branch)',
      'incomplete  a.md  sandwright/a-s1  1 commit, check still failing: new tests fail without the change',
    ]);
  });
});
