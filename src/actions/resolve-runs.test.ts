import type { ActionDeps } from './types.ts';
import { runRecord } from '#/test-support';
import { resolveRuns } from './resolve-runs.ts';

const now = new Date('2026-12-06T12:00:00.000Z');

const run = (id: string, overrides: Parameters<typeof runRecord>[0] = {}) =>
  runRecord({ id, status: 'failed', finishedAt: '2026-12-06T08:00:00.000Z', ...overrides });

const records = [
  run('a1', { batchId: 'b-1' }),
  run('a2', { batchId: 'b-1', status: 'incomplete' }),
  run('a3', { batchId: 'b-1', status: 'done' }),
  run('a4', { batchId: 'b-1', status: 'running' }),
  run('a5', { batchId: 'b-1', resolvedAt: '2026-12-06T09:00:00.000Z' }),
  run('b1', { batchId: 'b-2', finishedAt: '2026-12-06T11:00:00.000Z' }),
  run('b2', { batchId: 'b-2', status: 'stopped' }),
  run('b3', { batchId: 'b-2', status: 'interrupted', finishedAt: null }),
];

const deps = () => ({
  readRecords: vi.fn(async () => records),
  writeRecord: vi.fn(async () => {}),
  endComment: vi.fn<ActionDeps['endComment']>(async () => {}),
  now: () => now,
});

const written = (fakes: ReturnType<typeof deps>) =>
  fakes.writeRecord.mock.calls.map(([record]: readonly unknown[]) => record);

describe('resolveRuns', () => {
  it('resolves the runs of a batch that need attention, and no others', async () => {
    const fakes = deps();

    const result = await resolveRuns(
      { selection: { batchId: 'b-1' }, reason: 'fixed in 0.10.1' },
      fakes,
    );

    expect(written(fakes)).toEqual(
      [records[0], records[1]].map((record) => ({
        ...record,
        resolvedAt: now.toISOString(),
        resolvedReason: 'fixed in 0.10.1',
      })),
    );
    expect(result).toEqual({ ok: true, message: 'Resolved 2 runs: a1, a2.' });
  });

  it("edits each resolved run's comment", async () => {
    const fakes = deps();

    await resolveRuns({ selection: { batchId: 'b-1' }, reason: null }, fakes);

    expect(fakes.endComment.mock.calls.map(([{ record }]) => record.id)).toEqual(['a1', 'a2']);
  });

  it('resolves every failed run that finished before a time', async () => {
    const fakes = deps();

    const result = await resolveRuns(
      { selection: { failedBefore: new Date('2026-12-06T10:00:00.000Z') }, reason: null },
      fakes,
    );

    expect(written(fakes)).toEqual([
      { ...records[0], resolvedAt: now.toISOString(), resolvedReason: null },
    ]);
    expect(result).toEqual({ ok: true, message: 'Resolved 1 run: a1.' });
  });

  it('refuses when nothing matches', async () => {
    const fakes = deps();

    expect(await resolveRuns({ selection: { batchId: 'b-9' }, reason: null }, fakes)).toEqual({
      ok: false,
      reason: 'No run in batch b-9 needs attention. Nothing to resolve.',
    });
    expect(
      await resolveRuns(
        { selection: { failedBefore: new Date('2026-12-01T00:00:00.000Z') }, reason: null },
        fakes,
      ),
    ).toEqual({
      ok: false,
      reason: 'No unresolved run failed before 2026-12-01T00:00:00.000Z. Nothing to resolve.',
    });
    expect(fakes.writeRecord).not.toHaveBeenCalled();
  });

  it('refuses an invalid batch id', async () => {
    expect(
      await resolveRuns({ selection: { batchId: '../x' }, reason: null }, deps()),
    ).toMatchObject({ ok: false, reason: expect.stringContaining('Invalid batch id') });
  });
});
