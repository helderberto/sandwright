import { runRecord } from '#/test-support';
import { hasBlockedRun } from './has-blocked-run.ts';

const blocked = runRecord({ id: 'a', status: 'blocked', issue: { number: 7, title: 'Fix' } });

describe('hasBlockedRun', () => {
  it('finds an unresolved blocked run of the issue', () => {
    expect(hasBlockedRun({ records: [blocked], issue: 7 })).toBe(true);
  });

  it('ignores resolved runs, other statuses, other issues and the excluded run', () => {
    const records = [
      { ...blocked, id: 'b', resolvedAt: '2026-12-05T11:00:00.000Z' },
      { ...blocked, id: 'c', status: 'failed' as const },
      { ...blocked, id: 'd', issue: { number: 8, title: 'Other' } },
      blocked,
    ];

    expect(hasBlockedRun({ records, issue: 7, except: 'a' })).toBe(false);
  });
});
