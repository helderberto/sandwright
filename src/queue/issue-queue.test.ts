import { parseIssueQueue, toIssueQueue } from './issue-queue.ts';

const issue = {
  number: 7,
  title: 'Sort the table',
  body: 'Long body',
  url: 'https://github.com/me/app/issues/7',
  parent: 3,
  areas: [],
  priority: 'high' as const,
  blockers: [],
};

const queue = {
  repo: '/code/app',
  checkedAt: '2026-12-07T10:00:00.000Z',
  ready: [
    {
      number: 7,
      title: 'Sort the table',
      url: 'https://github.com/me/app/issues/7',
      priority: 'high',
      blockers: [],
    },
  ],
  blocked: [],
};

describe('toIssueQueue', () => {
  it('keeps what Up next shows, leaving out bodies', () => {
    expect(
      toIssueQueue({
        repo: '/code/app',
        checkedAt: '2026-12-07T10:00:00.000Z',
        queue: { ready: [issue], blocked: [] },
      }),
    ).toEqual(queue);
  });
});

describe('parseIssueQueue', () => {
  it('reads back a queue it wrote', () => {
    expect(parseIssueQueue(JSON.parse(JSON.stringify(queue)))).toEqual(queue);
  });

  it('refuses anything else', () => {
    expect(parseIssueQueue(null)).toBeNull();
    expect(parseIssueQueue({ ...queue, repo: 1 })).toBeNull();
    expect(parseIssueQueue({ ...queue, ready: [{ ...queue.ready[0], priority: 'urgent' }] })).toBe(
      null,
    );
    expect(parseIssueQueue({ ...queue, blocked: [{ ...queue.ready[0], blockers: ['1'] }] })).toBe(
      null,
    );
  });
});

describe('the next chore', () => {
  const chore = { brief: 'chores/deps.md', at: '2026-12-08T00:00:00.000Z' };

  it('rides along in the queue and reads back', () => {
    const made = toIssueQueue({
      repo: '/code/app',
      checkedAt: '2026-12-07T10:00:00.000Z',
      queue: { ready: [], blocked: [] },
      chore,
    });

    expect(made.chore).toEqual(chore);
    expect(parseIssueQueue(JSON.parse(JSON.stringify(made)))?.chore).toEqual(chore);
  });

  it('is left out when the project has none, and a malformed one is dropped', () => {
    expect(
      toIssueQueue({ repo: '/r', checkedAt: 'x', queue: { ready: [], blocked: [] } }),
    ).not.toHaveProperty('chore');
    expect(parseIssueQueue({ ...queue, chore: { brief: 1 } })).toEqual(queue);
  });
});
