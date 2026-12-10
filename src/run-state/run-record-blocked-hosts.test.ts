import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';
import { finishedRecord } from './run-record.ts';

const running = runRecord({ status: 'running' });
const finish = (outcome: Parameters<typeof finishedRecord>[0]['outcome']) =>
  finishedRecord({ record: running, outcome, aborted: false, now: '2026-12-05T10:00:00.000Z' });

describe('finishedRecord, blocked hosts', () => {
  it('keeps the hosts the network lock refused, secrets masked', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    const record = finish({
      commits: 1,
      completed: true,
      blockedHosts: ['evil.example', `${token}.example`],
    });

    expect(record.blockedHosts[0]).toBe('evil.example');
    expect(record.blockedHosts.join(' ')).not.toContain(token);
  });

  it('has none without any', () => {
    expect(finish({ commits: 1, completed: true }).blockedHosts).toEqual([]);
    expect(finish(new Error('boom')).blockedHosts).toEqual([]);
  });
});

describe('parseRunRecord, blocked hosts', () => {
  it('reads the list, dropping what is not text, and defaults to none', () => {
    expect(parseRunRecord({ ...running, blockedHosts: ['a.com', 3] })?.blockedHosts).toEqual([
      'a.com',
    ]);
    expect(parseRunRecord({ ...running, blockedHosts: undefined })?.blockedHosts).toEqual([]);
  });
});
