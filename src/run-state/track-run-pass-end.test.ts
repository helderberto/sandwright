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

  it("records each pass's cost", async () => {
    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'check-failed', contextSize: null, costUsd: 0.4 });
        await trackPass({ reason: 'check-failed', prompt: 'Fix the test.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        return { commits: 1, completed: true };
      },
    );

    expect(tracked.record.passes[0]?.costUsd).toBe(0.4);
    expect(tracked.record.passes[1]).not.toHaveProperty('costUsd');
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

  it('keeps the latest handoff on the record, masked, and off the pass', async () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');
    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({
          ended: 'check-failed',
          contextSize: null,
          handoff: {
            note: `Next: the form. Key ${token}`,
            failedCheck: { command: 'npm test', output: `FAIL ${token}` },
          },
        });
        return { commits: 1, completed: false };
      },
    );

    expect(tracked.record.handoff).toEqual({
      note: 'Next: the form. Key ***',
      failedCheck: { command: 'npm test', output: 'FAIL ***' },
    });
    expect(tracked.record.passes[0]).not.toHaveProperty('handoff');
  });

  it('keeps the earlier handoff when a pass end brings none', async () => {
    const handoff = { note: 'Next: the form.', failedCheck: null };
    const tracked = await trackRun(
      {
        record: { ...record, handoff },
        save: async () => {},
        signal: new AbortController().signal,
      },
      async ({ trackPass, trackPassEnd }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        await trackPassEnd({ ended: 'done', contextSize: null });
        return { commits: 1, completed: true };
      },
    );

    expect(tracked.record.handoff).toEqual(handoff);
  });
});
