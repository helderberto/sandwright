import { runRecord } from '#/test-support';
import { finishedRecord } from './run-record.ts';

const running = runRecord({ status: 'running' });

describe('finishedRecord, criteria only a person can check', () => {
  const finish = (outcome: Parameters<typeof finishedRecord>[0]['outcome']) =>
    finishedRecord({ record: running, outcome, aborted: false, now: '2026-12-05T10:00:00.000Z' });

  it('stays done and keeps the criteria only a person can check, secrets masked', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const record = finish({
      commits: 3,
      completed: true,
      needsYou: ['Run it on a Mac', `Use ${token}`],
    });

    expect(record).toMatchObject({ status: 'done', error: null });
    expect(record.needsYou).toHaveLength(2);
    expect(record.needsYou[0]).toBe('Run it on a Mac');
    expect(record.needsYou.join(' ')).not.toContain(token);
  });
});
