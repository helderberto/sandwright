import type { RunRecord } from '#/shared';
import { trackQueued } from './track-queued.ts';
import { trackRunBatch } from './track-run-batch.ts';

vi.mock('#/run-state', () => ({
  batchRunIdsSync: () => [],
  createSaveRecord: () => 'saver',
  pruneRunRecords: async () => [],
}));
vi.mock('./stop-on-ctrl-c.ts', () => ({ stopOnCtrlC: () => {} }));
vi.mock('./track-run-batch.ts', () => ({
  trackRunBatch: vi.fn(() => ({ stop: () => {}, save: (saver: string) => `batch:${saver}` })),
}));

describe('trackQueued', () => {
  it("tracks the batch with its runs' ids and wraps the saver in the batch's", async () => {
    const items = [{ record: { id: 'a' } as RunRecord }, { record: { id: 'b' } as RunRecord }];
    const plan = { parallel: 2, merge: false, budgetMs: null };

    const { save } = await trackQueued({
      items,
      track: { argv: ['--x'], plan, stamp: '1', now: 'now', watch: false },
      controller: new AbortController(),
    });

    expect(save).toBe('batch:saver');
    expect(trackRunBatch).toHaveBeenCalledWith({
      dir: expect.any(String),
      batch: expect.objectContaining({ id: '1', runIds: ['a', 'b'], argv: ['--x'] }),
    });
    process.removeAllListeners('SIGINT');
  });
});
