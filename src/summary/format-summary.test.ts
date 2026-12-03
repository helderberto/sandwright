import { formatSummary } from './format-summary.js';

describe('formatSummary', () => {
  it('prints one line per run with branch and commit count, or the error', () => {
    const lines = formatSummary([
      {
        job: { brief: '/w/a.md', branch: 'sandwright/a-s1' },
        outcome: { commits: 3, completed: true },
      },
      {
        job: { brief: '/w/b.md', branch: 'sandwright/b-s1' },
        outcome: { commits: 1, completed: false },
      },
      { job: { brief: '/w/c.md', branch: 'sandwright/c-s1' }, outcome: new Error('agent crashed') },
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
      { job: { brief: '/w/c.md', branch: 'sandwright/c-s1' }, outcome: timeout },
    ]);

    expect(line).toBe('failed      c.md  sandwright/c-s1  budget exceeded');
  });
});
