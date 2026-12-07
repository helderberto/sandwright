import { newBatch } from './batch-file.ts';
import { parseBatchFile } from './parse-batch-file.ts';

const batch = {
  ...newBatch({
    id: '20261205-0930',
    pid: 4242,
    cwd: '/home/me/app',
    argv: ['run', '--issues', '--watch'],
    options: { parallel: 2, merge: false, budgetMs: 3_600_000, watch: true },
    runIds: ['sandwright-a'],
    resume: { count: 1, gapMs: 60_000 },
    now: '2026-12-05T09:30:00.000Z',
  }),
  endedAt: '2026-12-05T10:30:00.000Z',
};

describe('parseBatchFile', () => {
  it('accepts a whole batch and keeps only its fields', () => {
    expect(parseBatchFile({ ...batch, extra: true })).toEqual(batch);
  });

  it.each([
    ['not an object', 'text'],
    ['an unsafe id', { ...batch, id: '../etc' }],
    ['no pid', { ...batch, pid: undefined }],
    ['an unknown task status', { ...batch, tasks: [{ runId: 'sandwright-a', status: 'lost' }] }],
    ['options without parallel', { ...batch, options: { ...batch.options, parallel: '2' } }],
    ['argv that is not strings', { ...batch, argv: [1] }],
  ])('refuses %s', (_, value) => {
    expect(parseBatchFile(value)).toBeNull();
  });

  it('keeps the next check of a watch, and reads a batch without one', () => {
    const checking = { ...batch, nextCheckAt: '2026-12-05T09:35:00.000Z' };
    expect(parseBatchFile(checking)).toEqual(checking);
    expect(parseBatchFile({ ...batch, nextCheckAt: undefined })).toEqual(batch);
  });

  it('drops a malformed resume, keeping the batch', () => {
    expect(parseBatchFile({ ...batch, resume: { count: 'x' } })).toEqual({
      ...batch,
      resume: null,
    });
  });
});
