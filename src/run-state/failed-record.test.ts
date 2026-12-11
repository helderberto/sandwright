import { RUN_STATUS, WAIT_REASON } from '#/shared';
import { runRecord } from '#/test-support';
import { failedRecord } from './failed-record.ts';

describe('failedRecord', () => {
  it('ends a queued run as failed, with why', () => {
    const queued = runRecord({
      status: RUN_STATUS.queued,
      startedAt: null,
      finishedAt: null,
      commits: null,
      waitingFor: { reason: WAIT_REASON.preflight },
    });

    expect(
      failedRecord({ record: queued, error: 'checks fail', now: '2026-12-05T11:00:00.000Z' }),
    ).toEqual({
      ...queued,
      status: RUN_STATUS.failed,
      finishedAt: '2026-12-05T11:00:00.000Z',
      error: 'checks fail',
      waitingFor: null,
    });
  });
});
