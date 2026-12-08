import { NotStartedError, RUN_STATUS, WAIT_REASON } from '#/shared';
import { runRecord } from '#/test-support';
import { notStartedRecord } from './not-started-record.ts';

describe('notStartedRecord', () => {
  it('ends a queued run as not started, with why', () => {
    const queued = runRecord({
      status: RUN_STATUS.queued,
      startedAt: null,
      finishedAt: null,
      commits: null,
      waitingFor: { reason: WAIT_REASON.parallel, limit: 2 },
    });
    expect(notStartedRecord({ record: queued, now: '2026-12-05T11:00:00.000Z' })).toEqual({
      ...queued,
      status: RUN_STATUS.notStarted,
      finishedAt: '2026-12-05T11:00:00.000Z',
      error: new NotStartedError().message,
      waitingFor: null,
    });
  });
});
