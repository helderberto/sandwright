import { newBatch } from '#/batches';
import { batchAlive } from './batch-alive.ts';

const batch = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run'],
  options: { parallel: 2, merge: true, budgetMs: null, watch: false },
  runIds: [],
  resume: null,
  now: '2026-12-05T09:30:00.000Z',
});
const command = 'node /usr/local/bin/sandwright run --issues';

describe('batchAlive', () => {
  it('is alive while its own sandwright run holds the pid', () => {
    const info = { kind: 'found', command, startedAt: new Date('2026-12-05T09:29:58Z') } as const;

    expect(batchAlive({ batch, info })).toBe(true);
  });

  it('is alive while sandwright watch holds the pid for the projects it covers', () => {
    const info = {
      kind: 'found',
      command: 'node /home/me/sandwright/bin/sandwright.js watch',
      startedAt: new Date('2026-12-05T09:29:58Z'),
    } as const;

    expect(batchAlive({ batch, info })).toBe(true);
  });

  it("can't be told apart from a live one when ps can't say", () => {
    expect(batchAlive({ batch, info: { kind: 'unverifiable' } })).toBe(true);
  });

  it.each([
    ['the pid is gone', { kind: 'gone' } as const],
    [
      'another program has the pid',
      { kind: 'found', command: '/usr/sbin/cupsd', startedAt: null } as const,
    ],
    [
      'a later sandwright run has the pid, after a restart',
      { kind: 'found', command, startedAt: new Date('2026-12-06T08:00:00Z') } as const,
    ],
  ])('is dead when %s', (_, info) => {
    expect(batchAlive({ batch, info })).toBe(false);
  });
});
