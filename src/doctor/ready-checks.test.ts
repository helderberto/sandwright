import { checkDisk, checkStale, checkWatches, countStale } from './ready-checks.ts';

const GB = 1024 ** 3;

describe('checkWatches', () => {
  it('passes when every listed project watches, is paused or spent its budget', () => {
    expect(checkWatches(['watching', 'paused', 'budget spent'])).toEqual({
      name: 'watches',
      ok: true,
      reason: '3 projects covered',
    });
  });

  it('fails a project with no live watch, without naming it', () => {
    expect(checkWatches(['watching', 'not watching', 'not watching'])).toEqual({
      name: 'watches',
      ok: false,
      reason: '2 of 3 projects have no live watch',
    });
  });

  it('passes with no listed projects', () => {
    expect(checkWatches([])).toEqual({ name: 'watches', ok: true, reason: 'no projects listed' });
  });
});

describe('checkDisk', () => {
  it('passes when every folder has enough free space', () => {
    expect(checkDisk([5 * GB, 2 * GB])).toEqual({
      name: 'disk',
      ok: true,
      reason: 'at least 1 GB free',
    });
  });

  it('fails when a folder runs low', () => {
    expect(checkDisk([5 * GB, GB / 2])).toEqual({
      name: 'disk',
      ok: false,
      reason: '1 folder below 1 GB free',
    });
  });
});

describe('checkStale', () => {
  it('passes with no stale processes', () => {
    expect(checkStale(0)).toEqual({ name: 'stale', ok: true, reason: 'none' });
  });

  it('fails with a slot or batch whose process is gone', () => {
    expect(checkStale(2)).toEqual({
      name: 'stale',
      ok: false,
      reason: '2 slots or batches whose process is gone',
    });
  });
});

describe('countStale', () => {
  const batch = { pid: 1, endedAt: null, stopped: false, resumedAt: null };

  it('counts open batches and slots whose process died', () => {
    const isAlive = (pid: number) => pid === 1;

    expect(
      countStale({
        batches: [batch, { ...batch, pid: 2 }, { ...batch, pid: 3, endedAt: '2026-12-14' }],
        slotPids: [1, 4],
        isAlive,
      }),
    ).toBe(2);
  });

  it('skips batches stopped or already resumed', () => {
    expect(
      countStale({
        batches: [
          { ...batch, stopped: true },
          { ...batch, resumedAt: '2026-12-14' },
        ],
        slotPids: [],
        isAlive: () => false,
      }),
    ).toBe(0);
  });
});
