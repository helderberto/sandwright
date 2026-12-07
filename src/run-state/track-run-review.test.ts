import type { Review, RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({ status: 'queued', startedAt: null, finishedAt: null, commits: null });

const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 3, problem: 'Off by one' }],
};
const APPROVE: Review = { verdict: 'approve', findings: [] };

describe('trackRun, reviews', () => {
  it('moves to reviewing while the reviewer works', async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});

    await trackRun(
      { record, save, signal: new AbortController().signal, now: () => 'now' },
      async ({ trackReview }) => {
        await trackReview(async () => {
          expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'reviewing' }));
          return APPROVE;
        });
        return { commits: 1, completed: true };
      },
    );
  });

  it("keeps each round's verdict and findings in the run's state", async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});
    const times = ['09:00', '09:01', '09:02', '09:03', '09:04'];

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, now: () => times.shift() ?? '' },
      async ({ trackReview }) => {
        await trackReview(async () => CHANGES);
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({ reviews: [{ round: 1, at: '09:02', ...CHANGES }] }),
        );
        await trackReview(async () => APPROVE);
        return { commits: 1, completed: true };
      },
    );

    expect(tracked.record.reviews).toEqual([
      { round: 1, at: '09:02', ...CHANGES },
      { round: 2, at: '09:04', ...APPROVE },
    ]);
  });
});
