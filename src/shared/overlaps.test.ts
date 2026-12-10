import { runRecord } from '#/test-support';
import { overlapText, overlapsOf } from './overlaps.ts';
import type { RunRecord } from './types.ts';

const diffOf = (...paths: string[]) => ({
  files: paths.map((path) => ({ path, added: 1, removed: 0 })),
  added: paths.length,
  removed: 0,
  compareUrl: null,
});

const running = (overrides: Partial<RunRecord>): RunRecord =>
  runRecord({ status: 'running', ...overrides });

const first = running({
  id: 'run-a',
  issue: { number: 12, title: 'a' },
  startedAt: '2026-12-05T09:30:00.000Z',
  diff: diffOf('src/a.ts', 'src/b.ts'),
});
const second = running({
  id: 'run-b',
  issue: { number: 13, title: 'b' },
  startedAt: '2026-12-05T09:40:00.000Z',
  diff: diffOf('src/b.ts', 'src/c.ts'),
});

describe('overlapsOf', () => {
  it('flags both runs that changed the same file, the later one marked', () => {
    expect(overlapsOf([first, second])).toEqual([
      { runId: 'run-a', other: 'run-b', otherLabel: '#13', files: ['src/b.ts'], later: false },
      { runId: 'run-b', other: 'run-a', otherLabel: '#12', files: ['src/b.ts'], later: true },
    ]);
  });

  it('ignores runs that share no file', () => {
    expect(overlapsOf([first, running({ id: 'run-c', diff: diffOf('src/z.ts') })])).toEqual([]);
  });

  it('ignores runs that are not running, other repos and runs with no diff', () => {
    expect(
      overlapsOf([
        first,
        { ...second, status: 'done' },
        { ...second, repo: '/home/me/other' },
        { ...second, diff: null },
      ]),
    ).toEqual([]);
  });
});

describe('overlapText', () => {
  it('names the files and the other run', () => {
    const [overlap] = overlapsOf([first, second]);

    expect(overlap && overlapText(overlap)).toBe('src/b.ts also changed by #13');
  });
});
