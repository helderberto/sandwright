import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({
  status: 'queued',
  startedAt: null,
  finishedAt: null,
  commits: null,
});

const clock = () => {
  const minutes = ['01', '02', '03', '04', '05', '06'];
  return vi.fn(() => `2026-12-05T10:${minutes.shift() ?? '59'}:00.000Z`);
};

const limit = () => Promise.reject(new Error('Plan limit reached'));

describe('trackRun, paused at a plan limit', () => {
  it('saves the run as paused with its resume time, ending the pass the limit cut short', async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});

    await trackRun(
      { record, save, signal: new AbortController().signal, now: clock() },
      async ({ trackPass }, pause) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, limit).catch(() => {});
        await pause.paused('2026-12-05T18:00:00.000Z');
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({
            status: 'paused',
            resumesAt: '2026-12-05T18:00:00.000Z',
            passes: [expect.objectContaining({ endedAt: '2026-12-05T10:03:00.000Z' })],
          }),
        );
        await pause.resumed();
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({ status: 'running', resumesAt: null }),
        );
        return { commits: 1, completed: true };
      },
    );
  });

  it('ends a run stopped while paused as stopped, with no resume time', async () => {
    const stop = new AbortController();

    const tracked = await trackRun(
      { record, save: async () => {}, signal: stop.signal, now: clock() },
      async (_, pause) => {
        await pause.paused(null);
        stop.abort(new Error('Stopped with sandwright stop'));
        throw stop.signal.reason;
      },
    );

    expect(tracked.record).toMatchObject({ status: 'stopped', resumesAt: null });
  });
});
