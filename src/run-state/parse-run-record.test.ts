import type { RunRecord } from '#/shared';
import { newestFirst, parseRunRecord } from './parse-run-record.ts';

const record: RunRecord = {
  id: 'sandwright-42-sort-20261205-0930',
  batchId: '20261205-0930',
  name: '42-sort',
  repo: '/home/me/app',
  branch: 'sandwright/42-sort-20261205-0930',
  brief: '',
  model: 'claude-opus-5-5',
  sandbox: 'seatbelt',
  maxIterations: 10,
  issue: { number: 42, title: 'Sort' },
  status: 'done',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: '2026-12-05T09:30:01.000Z',
  finishedAt: '2026-12-05T10:00:00.000Z',
  commits: 2,
  error: null,
  prUrl: 'https://github.com/me/app/pull/9',
  logPath: '/home/me/.local/state/sandwright/logs/42-sort-20261205-0930.log',
  pid: 4242,
};

describe('parseRunRecord', () => {
  it('accepts a whole record and keeps only its fields', () => {
    expect(parseRunRecord({ ...record, extra: true })).toEqual(record);
  });

  it('accepts a record with no issue and nothing finished', () => {
    const queued = {
      ...record,
      issue: null,
      status: 'queued',
      startedAt: null,
      finishedAt: null,
      commits: null,
      prUrl: null,
    };

    expect(parseRunRecord(queued)).toEqual(queued);
  });

  it.each([
    ['not an object', 'text'],
    ['null', null],
    ['an unknown status', { ...record, status: 'exploded' }],
    ['an unknown sandbox', { ...record, sandbox: 'docker' }],
    ['an unsafe id', { ...record, id: '../etc' }],
    ['a missing field', { ...record, logPath: undefined }],
    ['a malformed issue', { ...record, issue: { number: '42' } }],
    ['a string pid', { ...record, pid: '4242' }],
  ])('rejects %s', (_, value) => {
    expect(parseRunRecord(value)).toBeNull();
  });
});

describe('newestFirst', () => {
  it('orders records by when they were queued, newest first', () => {
    const older = { ...record, id: 'a', queuedAt: '2026-12-04T09:00:00.000Z' };
    const newer = { ...record, id: 'b', queuedAt: '2026-12-05T09:00:00.000Z' };

    expect(newestFirst([older, newer]).map(({ id }) => id)).toEqual(['b', 'a']);
  });

  it('orders a batch by id when queued together', () => {
    const b = { ...record, id: 'b' };
    const a = { ...record, id: 'a' };

    expect(newestFirst([b, a]).map(({ id }) => id)).toEqual(['a', 'b']);
  });
});
