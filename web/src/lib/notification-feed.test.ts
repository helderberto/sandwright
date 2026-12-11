import { makeRun } from '#/test-support';

import { notificationFeed, unreadCount } from './notification-feed';

const NOW = Date.parse('2026-12-11T12:00:00Z');
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();

describe('notificationFeed', () => {
  it('lists what finished or needs you, newest first, with the run to open', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done', finishedAt: ago(5), commits: 3 }),
      makeRun({ id: 'b', status: 'failed', finishedAt: ago(1), error: 'tests failed' }),
    ];

    const feed = notificationFeed({ runs, now: NOW });

    expect(feed.map((item) => item.runId)).toEqual(['b', 'a']);
    expect(feed[0]).toMatchObject({ attention: true, at: ago(1) });
    expect(feed[0]?.body).toContain('tests failed');
    expect(feed[1]).toMatchObject({ attention: false, body: '3 commits' });
  });

  it('leaves out runs still going and runs older than a week', () => {
    const runs = [
      makeRun({ id: 'live', status: 'running', finishedAt: null }),
      makeRun({ id: 'old', status: 'done', finishedAt: ago(24 * 8) }),
    ];

    expect(notificationFeed({ runs, now: NOW })).toEqual([]);
  });

  it('keeps the latest 50', () => {
    const runs = Array.from({ length: 60 }, (_, index) =>
      makeRun({ id: `r${index}`, status: 'done', finishedAt: ago(index / 10) }),
    );

    expect(notificationFeed({ runs, now: NOW })).toHaveLength(50);
  });
});

describe('unreadCount', () => {
  it('counts what came after the list was last opened', () => {
    const runs = [
      makeRun({ id: 'a', status: 'done', finishedAt: ago(5) }),
      makeRun({ id: 'b', status: 'failed', finishedAt: ago(1) }),
    ];
    const feed = notificationFeed({ runs, now: NOW });

    expect(unreadCount({ feed, seenAt: ago(2) })).toBe(1);
    expect(unreadCount({ feed, seenAt: null })).toBe(2);
    expect(unreadCount({ feed, seenAt: ago(0) })).toBe(0);
  });
});
