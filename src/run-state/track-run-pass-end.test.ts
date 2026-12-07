import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({ status: 'queued', startedAt: null, finishedAt: null, commits: null });

describe('trackRun, a pass end', () => {
  it('records how the latest pass ended and its context size', async () => {
    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'handoff', contextSize: 150_000 });
        await trackPass({ reason: 'handoff', prompt: 'Carry on.' }, async () => {});
        return { commits: 1, completed: false };
      },
    );

    expect(tracked.record.passes).toMatchObject([
      { number: 1, ended: 'handoff', contextSize: 150_000 },
      { number: 2, reason: 'handoff', ended: null, contextSize: null },
    ]);
  });

  it('saves the pass end', async () => {
    const save = vi.fn(async () => {});

    await trackRun(
      { record, save, signal: new AbortController().signal },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({ passes: [expect.objectContaining({ ended: 'done' })] }),
        );
        return { commits: 1, completed: true };
      },
    );
  });
});
