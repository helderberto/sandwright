import { machineReport, streakReport } from './health-report.ts';

describe('streakReport', () => {
  it('names the cause and the runs, and says when the watch rechecks', () => {
    const { title, body } = streakReport({
      streak: {
        cause: 'error: sandbox died',
        runs: [{ id: 'run-3', branch: 'sandwright/x', status: 'failed' } as never],
      },
      repo: '/me/app',
      auto: true,
    });

    expect(title).toBe('Factory health: 3 runs in app failed the same way');
    expect(body).toContain('`error: sandbox died`');
    expect(body).toContain('`run-3`');
    expect(body).toContain('rechecks');
  });

  it('asks for a manual close when nothing can recheck the cause', () => {
    const { body } = streakReport({
      streak: { cause: 'error: x', runs: [] },
      repo: '/me/app',
      auto: false,
    });

    expect(body).not.toContain('rechecks');
    expect(body).toContain('close this issue');
  });
});

describe('machineReport', () => {
  it('names the failing doctor check and its fix', () => {
    const { title, body } = machineReport({
      check: { id: 'vm', label: 'VM', status: 'fail', detail: 'is stopped', fix: 'limactl start' },
      repo: '/me/app',
    });

    expect(title).toContain('app');
    expect(body).toContain('VM');
    expect(body).toContain('is stopped');
    expect(body).toContain('limactl start');
    expect(body).toContain('rechecks');
  });
});
