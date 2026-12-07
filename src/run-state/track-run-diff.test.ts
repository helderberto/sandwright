import type { RunDiff } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({ status: 'queued', startedAt: null, finishedAt: null, commits: null });

const diffOf = (added: number): RunDiff => ({
  files: [{ path: 'src/login.ts', added, removed: 1 }],
  added,
  removed: 1,
  compareUrl: null,
});

describe('trackRun, the diff summary', () => {
  it('records the diff when a pass ends, and saves it', async () => {
    const save = vi.fn(async () => {});
    const readDiff = vi.fn(async () => diffOf(4));

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, readDiff },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ diff: diffOf(4) }));
        return { commits: 1, completed: true };
      },
    );

    expect(readDiff).toHaveBeenCalledWith(expect.objectContaining({ branch: record.branch }));
    expect(tracked.record.diff).toEqual(diffOf(4));
  });

  it('updates the diff on later passes', async () => {
    const readDiff = vi
      .fn<() => Promise<RunDiff | null>>()
      .mockResolvedValueOnce(diffOf(4))
      .mockResolvedValueOnce(diffOf(9));

    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal, readDiff },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'check-failed', contextSize: null });
        await trackPass({ reason: 'check-failed', prompt: 'Fix the test.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        return { commits: 2, completed: true };
      },
    );

    expect(tracked.record.diff).toEqual(diffOf(9));
  });

  it('keeps the last diff when git can no longer tell', async () => {
    const readDiff = vi
      .fn<() => Promise<RunDiff | null>>()
      .mockResolvedValueOnce(diffOf(4))
      .mockRejectedValueOnce(new Error('git broke'));

    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal, readDiff },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'check-failed', contextSize: null });
        await trackPass({ reason: 'check-failed', prompt: 'Fix the test.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        return { commits: 2, completed: true };
      },
    );

    expect(tracked.record.diff).toEqual(diffOf(4));
  });
});
