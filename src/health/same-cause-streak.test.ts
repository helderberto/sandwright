import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { sameCauseStreak } from './same-cause-streak.ts';

const finished = ({ n, ...overrides }: Partial<RunRecord> & { n: number }) =>
  runRecord({
    id: `run-${n}`,
    status: 'failed',
    error: 'sandbox died',
    finishedAt: `2026-12-05T10:0${n}:00.000Z`,
    ...overrides,
  });

const input = (records: readonly RunRecord[]) => ({
  records,
  repo: '/home/me/app',
  since: '1970-01-01T00:00:00.000Z',
});

describe('sameCauseStreak', () => {
  it('finds 3 runs in a row that ended the same way', () => {
    const streak = sameCauseStreak(
      input([finished({ n: 1 }), finished({ n: 2 }), finished({ n: 3 })]),
    );

    expect(streak?.cause).toBe('error: sandbox died');
    expect(streak?.runs.map(({ id }) => id)).toEqual(['run-3', 'run-2', 'run-1']);
  });

  it('finds nothing for 2 runs, or for different causes', () => {
    expect(sameCauseStreak(input([finished({ n: 1 }), finished({ n: 2 })]))).toBeNull();
    expect(
      sameCauseStreak(
        input([finished({ n: 1 }), finished({ n: 2, error: 'disk full' }), finished({ n: 3 })]),
      ),
    ).toBeNull();
  });

  it('is broken by a run that got through', () => {
    const records = [finished({ n: 1 }), finished({ n: 2, status: 'done' }), finished({ n: 3 })];

    expect(sameCauseStreak(input(records))).toBeNull();
  });

  it('skips runs still going, other projects and runs from before since', () => {
    const records = [
      finished({ n: 1 }),
      finished({ n: 2, status: 'running', finishedAt: null }),
      finished({ n: 3, repo: '/home/me/api' }),
      finished({ n: 4 }),
      finished({ n: 5 }),
    ];

    expect(sameCauseStreak(input(records))?.runs).toHaveLength(3);
    expect(sameCauseStreak({ ...input(records), since: '2026-12-05T10:02:30.000Z' })).toBeNull();
  });

  it('does not count machine stops, so they neither join nor break a streak', () => {
    const machine = { error: 'Setup failed (exit 255) without output.' };
    const records = [
      finished({ n: 1 }),
      finished({ n: 2, ...machine }),
      finished({ n: 3 }),
      finished({ n: 4, ...machine }),
      finished({ n: 5 }),
    ];

    expect(sameCauseStreak(input(records))?.runs.map(({ id }) => id)).toEqual([
      'run-5',
      'run-3',
      'run-1',
    ]);
  });

  it('finds no streak in machine stops alone', () => {
    const machine = { error: 'Setup failed (exit 255) without output.' };
    const records = [1, 2, 3].map((n) => finished({ n, ...machine }));

    expect(sameCauseStreak(input(records))).toBeNull();
  });
});
