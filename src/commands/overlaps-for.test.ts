import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { overlapsFor } from './overlaps-for.ts';

const diff = {
  files: [{ path: 'a.ts', added: 1, removed: 0 }],
  added: 1,
  removed: 0,
  compareUrl: null,
};
const running = (id: string, startedAt: string): RunRecord =>
  runRecord({ id, status: 'running', startedAt, diff });

describe('overlapsFor', () => {
  it('has no overlaps to read without records', () => {
    expect(overlapsFor({ runId: 'a', readRecords: undefined })).toEqual({});
  });

  it("keeps only the run's own side of each pair", async () => {
    const records = [
      running('a', '2026-12-05T09:00:00.000Z'),
      running('b', '2026-12-05T09:10:00.000Z'),
    ];

    const { overlaps } = overlapsFor({ runId: 'b', readRecords: async () => records });

    expect(await overlaps?.()).toMatchObject([{ runId: 'b', other: 'a', later: true }]);
  });

  it('finds none when the records cannot be read', async () => {
    const { overlaps } = overlapsFor({
      runId: 'b',
      readRecords: async () => Promise.reject(new Error('no')),
    });

    expect(await overlaps?.()).toEqual([]);
  });
});
