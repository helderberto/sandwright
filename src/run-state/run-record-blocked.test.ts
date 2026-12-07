import { RUN_STATUS, triageRuns } from '#/shared';
import { runRecord } from '#/test-support';
import { finishedRecord } from './run-record.ts';

const REASON = 'npm test fails the same way on main.';

const finished = ({ blocked, aborted = false }: { blocked: string; aborted?: boolean }) =>
  finishedRecord({
    record: runRecord({ status: 'running' }),
    outcome: { commits: 2, completed: false, blocked },
    aborted,
    now: '2026-12-07T10:00:00.000Z',
  });

describe('run records, blocked', () => {
  it('is a status', () => {
    expect(RUN_STATUS.blocked).toBe('blocked');
  });

  it("ends blocked, with the agent's reason as its error, keeping its commits", () => {
    expect(finished({ blocked: REASON })).toMatchObject({
      status: 'blocked',
      commits: 2,
      error: REASON,
    });
  });

  it('masks a secret in the reason', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    expect(finished({ blocked: `Needs ${token}` }).error).not.toContain(token);
  });

  it('is stopped when it was stopped', () => {
    expect(finished({ blocked: REASON, aborted: true }).status).toBe('stopped');
  });

  it('needs attention', () => {
    const record = finished({ blocked: REASON });

    expect(triageRuns({ runs: [record] }).get(record.id)?.attention).toBe(true);
  });
});
