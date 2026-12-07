import { formatStatusReport } from './format-status-report.ts';
import type { StatusReport } from './status-report.ts';

const report: StatusReport = {
  running: [
    {
      id: 'sandwright-docs-20261205-1130',
      shortId: 'abc123',
      task: 'docs',
      repo: '/home/me/app',
      phase: 'checking',
      phaseDetail: 'npm test, 2 of 3',
      startedAt: '2026-12-05T11:30:00.000Z',
    },
  ],
  needsYou: [
    {
      id: 'sandwright-42-sort-20261205-1130',
      shortId: 'def456',
      task: '#42',
      repo: '/home/me/app',
      status: 'failed',
      cause: 'Something broke',
    },
  ],
  queues: [
    {
      repo: '/home/me/app',
      checkedAt: '2026-12-05T11:00:00.000Z',
      ready: [{ number: 7, title: 'Add search', url: 'u7', priority: 'high', blockers: [] }],
      blocked: [{ number: 8, title: 'Ship', url: 'u8', priority: 'low', blockers: [7] }],
    },
  ],
  limits: { maxAgents: 3, running: 1, pausedUntil: '2026-12-05T13:00:00.000Z' },
  usage: {
    recordedAt: '2026-12-05T11:59:00.000Z',
    fiveHour: { usedPercentage: 40.4, resetsAt: '2026-12-05T14:00:00.000Z' },
    sevenDay: { usedPercentage: 12, resetsAt: '2026-12-09T00:00:00.000Z' },
  },
  dashboardUrl: 'http://127.0.0.1:4477',
};

const empty: StatusReport = {
  running: [],
  needsYou: [],
  queues: [],
  limits: { maxAgents: null, running: 0, pausedUntil: null },
  usage: null,
  dashboardUrl: null,
};

const ESCAPE = '\u001B';

describe('formatStatusReport', () => {
  const text = formatStatusReport({ report, color: false }).join('\n');

  it('shows running runs with their phase', () => {
    expect(text).toContain('Running (1)');
    expect(text).toMatch(/abc123 +docs +checking: npm test, 2 of 3/);
  });

  it('shows what needs you with its cause', () => {
    expect(text).toContain('Needs you (1)');
    expect(text).toMatch(/! def456 +#42 +failed: Something broke/);
  });

  it('shows the queue and its blocked issues', () => {
    expect(text).toContain('app: 1 ready, 1 blocked');
    expect(text).toContain('#7 Add search');
    expect(text).toContain('#8 Ship (waits for #7)');
  });

  it('shows limits, plan usage and the dashboard', () => {
    expect(text).toContain('Agents: 1 running of 3 at most');
    expect(text).toContain('Paused at the plan limit until 2026-12-05T13:00:00.000Z');
    expect(text).toContain('Plan usage: 5h 40%, week 12%');
    expect(text).toContain('Dashboard: http://127.0.0.1:4477');
  });

  it('says so when nothing is going on', () => {
    const lines = formatStatusReport({ report: empty, color: false });
    expect(lines).toEqual([
      'Running: nothing.',
      'Needs you: nothing.',
      'Queue: unknown. sandwright runs --next checks GitHub.',
      'Agents: 0 running, no cap',
      'Dashboard: not running. Start it with sandwright dashboard.',
    ]);
  });

  it('has no escape codes without colour', () => {
    expect(text).not.toContain(ESCAPE);
  });

  it('colours what needs you on a terminal', () => {
    const coloured = formatStatusReport({ report, color: true }).join('\n');
    expect(coloured).toContain(ESCAPE);
  });
});
