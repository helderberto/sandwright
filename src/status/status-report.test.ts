import { runRecord } from '#/test-support';
import { statusReport } from './status-report.ts';

const running = runRecord({
  id: 'sandwright-docs-20261205-1130',
  name: 'docs',
  status: 'running',
  phase: 'checking',
  phaseDetail: 'npm test, 2 of 3',
  finishedAt: null,
});

const failed = runRecord({
  id: 'sandwright-42-sort-20261205-1130',
  name: '42-sort',
  issue: { number: 42, title: 'Sort' },
  status: 'failed',
  error: 'Something broke',
});

const blocked = runRecord({
  id: 'sandwright-auth-20261205-1130',
  name: 'auth',
  brief: '/home/me/app/.sandwright/briefs/auth.md',
  status: 'blocked',
});

const queue = {
  repo: '/home/me/app',
  checkedAt: '2026-12-05T11:00:00.000Z',
  ready: [{ number: 7, title: 'Add search', url: 'u7', priority: 'high' as const, blockers: [] }],
  blocked: [{ number: 8, title: 'Ship', url: 'u8', priority: 'low' as const, blockers: [7] }],
};

const usage = {
  recordedAt: '2026-12-05T11:59:00.000Z',
  fiveHour: { usedPercentage: 40, resetsAt: '2026-12-05T14:00:00.000Z' },
  sevenDay: null,
};

const pause = {
  since: '2026-12-05T11:00:00.000Z',
  resetAt: null,
  until: '2026-12-05T13:00:00.000Z',
};

const report = statusReport({
  records: [running, failed, blocked, runRecord({ status: 'done' })],
  machine: {
    maxAgents: 3,
    usage,
    queues: [queue],
    pauses: [pause],
    dashboardUrl: 'http://127.0.0.1:4477',
  },
});

describe('statusReport', () => {
  it('lists running runs with their phase', () => {
    expect(report.running).toEqual([
      expect.objectContaining({
        id: running.id,
        shortId: expect.any(String),
        task: 'docs',
        phase: 'checking',
        phaseDetail: 'npm test, 2 of 3',
      }),
    ]);
  });

  it('lists runs that need you with their cause', () => {
    expect(report.needsYou).toEqual([
      expect.objectContaining({
        id: failed.id,
        task: '#42',
        status: 'failed',
        cause: 'Something broke',
      }),
      expect.objectContaining({
        id: blocked.id,
        task: 'auth',
        status: 'blocked',
        cause: 'blocked',
      }),
    ]);
  });

  it('keeps the queue, limits, usage and dashboard', () => {
    expect(report).toEqual(
      expect.objectContaining({
        queues: [queue],
        limits: { maxAgents: 3, running: 1, pausedUntil: '2026-12-05T13:00:00.000Z' },
        usage,
        dashboardUrl: 'http://127.0.0.1:4477',
      }),
    );
  });

  it('is not paused with no pause recorded', () => {
    const quiet = statusReport({
      records: [],
      machine: { maxAgents: null, usage: null, queues: [], pauses: [], dashboardUrl: null },
    });
    expect(quiet.limits.pausedUntil).toBeNull();
  });
});
