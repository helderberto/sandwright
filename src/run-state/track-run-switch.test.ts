import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({
  status: 'queued',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  startedAt: null,
  finishedAt: null,
  commits: null,
  passes: [],
  currentPass: null,
});

describe('trackRun, handed to the next agent', () => {
  it('saves the new agent and model, and the switch after the passes so far', async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});

    const tracked = await trackRun(
      {
        record,
        save,
        signal: new AbortController().signal,
        now: () => '2026-12-05T10:05:00.000Z',
      },
      async ({ trackPass }, track) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, () =>
          Promise.reject(new Error('Plan limit reached')),
        ).catch(() => {});
        await track.switched({
          from: 'claude-code',
          to: 'codex',
          reason: 'its plan limit resets at 2026-12-05T15:00:00.000Z',
          model: 'gpt',
        });
        return { commits: 1, completed: true };
      },
    );

    expect(save.mock.calls.at(-2)?.[0]).toMatchObject({
      status: 'running',
      agent: 'codex',
      model: 'gpt',
      passes: [{ endedAt: '2026-12-05T10:05:00.000Z' }],
    });
    expect(tracked.record.switches).toEqual([
      {
        from: 'claude-code',
        to: 'codex',
        reason: 'its plan limit resets at 2026-12-05T15:00:00.000Z',
        at: '2026-12-05T10:05:00.000Z',
        afterPass: 1,
      },
    ]);
  });
});
