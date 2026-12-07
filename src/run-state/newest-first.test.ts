import { runRecord } from '#/test-support';
import { newestFirst } from './parse-run-record.ts';

describe('newestFirst', () => {
  it('orders records by when they were queued, newest first', () => {
    const older = runRecord({ id: 'a', queuedAt: '2026-12-04T09:00:00.000Z' });
    const newer = runRecord({ id: 'b', queuedAt: '2026-12-05T09:00:00.000Z' });

    expect(newestFirst([older, newer]).map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('orders a batch by id when queued together', () => {
    const b = runRecord({ id: 'b' });
    const a = runRecord({ id: 'a' });

    expect(newestFirst([b, a]).map(({ id }) => id)).toEqual(['a', 'b']);
  });
});
