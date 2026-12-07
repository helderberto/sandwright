import { runRecord } from '#/test-support';
import { formatRuns } from './format-runs.ts';

const now = new Date('2026-12-05T12:00:00.000Z');

describe('formatRuns', () => {
  it('lists each run on one line: id, status, task, branch and age, in columns', () => {
    const lines = formatRuns({
      records: [
        runRecord({
          id: 'sandwright-42-sort-20261205-1130',
          name: '42-sort',
          branch: 'sandwright/42-sort-20261205-1130',
          issue: { number: 42, title: 'Sort' },
          status: 'running',
          queuedAt: '2026-12-05T11:30:00.000Z',
        }),
        runRecord({ queuedAt: '2026-12-03T09:30:00.000Z' }),
      ],
      now,
    });

    expect(lines).toEqual([
      'ID                                  STATUS      TASK       BRANCH                              AGE',
      'sandwright-42-sort-20261205-1130    running     #42        sandwright/42-sort-20261205-1130    30m',
      'sandwright-fix-login-20261205-0930  incomplete  fix-login  sandwright/fix-login-20261205-0930  2d',
    ]);
  });

  it.each([
    ['2026-12-05T11:59:30.000Z', 'now'],
    ['2026-12-05T09:00:00.000Z', '3h'],
  ])('shows a run queued at %s as %s old', (queuedAt, age) => {
    const [, line] = formatRuns({ records: [runRecord({ queuedAt })], now });

    expect(line?.endsWith(`  ${age}`)).toBe(true);
  });

  it('shows the phase of a running run', () => {
    const [, line] = formatRuns({
      records: [runRecord({ status: 'running', phase: 'checking' })],
      now,
    });

    expect(line).toContain('  running (checking)  ');
  });

  it('shows a resolved run as resolved', () => {
    const [, line] = formatRuns({
      records: [runRecord({ status: 'failed', resolvedAt: '2026-12-05T11:00:00.000Z' })],
      now,
    });

    expect(line).toContain('  resolved  ');
  });

  it('says when there are no runs', () => {
    expect(formatRuns({ records: [], now })).toEqual([
      'No runs in the last seven days. Start one with sandwright run.',
    ]);
  });
});
