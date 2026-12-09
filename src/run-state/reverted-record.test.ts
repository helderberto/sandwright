import { queuedRecord } from './run-record.ts';
import { revertedRecord } from './reverted-record.ts';

const record = queuedRecord({
  job: { name: 'sort', branch: 'sandwright/sort-1', issue: null, brief: 'b' } as never,
  run: {
    batchId: 'b',
    pid: 1,
    now: '2026-12-05T09:30:00.000Z',
    base: null,
    batch: null,
    lineage: null,
    resume: null,
    origin: 'issue',
  },
});
const at = '2026-12-05T10:00:00.000Z';
const failed = { command: 'npm test', output: 'boom' };

describe('revertedRecord', () => {
  it('keeps the revert pull request and why', () => {
    const check = { passed: false, failed, revert: 'https://github.com/o/r/pull/9' };

    expect(revertedRecord({ record, check, at }).revert).toEqual({
      url: 'https://github.com/o/r/pull/9',
      reason: 'npm test failed',
      at,
    });
  });

  it.each([
    { passed: true },
    { passed: false, failed, held: 'red' as const },
    { passed: false, failed, revert: new Error('no') },
    undefined,
  ])('leaves the record alone for %j', (check) => {
    expect(revertedRecord({ record, check, at })).toBe(record);
  });
});
