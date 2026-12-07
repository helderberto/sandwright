import { runRecord } from '#/test-support';
import { finishedRecord, queuedRecord } from './run-record.ts';

describe('run records, with reviews', () => {
  it('starts with no review rounds', () => {
    const { reviews } = queuedRecord({
      job: { ...runRecord(), issue: null },
      run: {
        batchId: 's1',
        pid: 1,
        now: '2026-12-05T09:30:00.000Z',
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'brief',
      },
    });

    expect(reviews).toEqual([]);
  });

  it('is incomplete, as review not passed, when the reviewer never approved', () => {
    const record = runRecord({ status: 'running' });

    expect(
      finishedRecord({
        record,
        outcome: { commits: 2, completed: false, reviewNotPassed: true },
        aborted: false,
        now: '2026-12-05T10:00:00.000Z',
      }),
    ).toMatchObject({ status: 'incomplete', commits: 2, error: 'Review not passed' });
  });
});
