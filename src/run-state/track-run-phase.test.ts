import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record = runRecord({
  status: 'queued',
  startedAt: null,
  finishedAt: null,
  commits: null,
  waitingFor: { reason: 'parallel', limit: 2 },
});

const minutes = (count: number) =>
  Array.from(
    { length: count },
    (_, i) => `2026-12-05T09:${String(i + 1).padStart(2, '0')}:00.000Z`,
  );

const saved = () => vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});

describe('trackRun, phases', () => {
  it('moves to waiting, with why, and back to checking when the check starts', async () => {
    const save = saved();

    await trackRun(
      { record, save, signal: new AbortController().signal, now: vi.fn(() => 'now') },
      async ({ trackWait, trackCheck }) => {
        await trackWait('Waiting for a check slot');
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({ phase: 'waiting', phaseDetail: 'Waiting for a check slot' }),
        );
        await trackCheck({ command: 'npm test', number: 1, total: 1 });
        expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'checking' }));
        return { commits: 1, completed: true };
      },
    );
  });

  it('starts in setup, no longer waiting', async () => {
    const save = saved();

    await trackRun(
      { record, save, signal: new AbortController().signal, now: vi.fn(() => 'now') },
      async () => {
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({
            phase: 'setup',
            phaseSince: 'now',
            timeline: [{ phase: 'setup', since: 'now' }],
            waitingFor: null,
          }),
        );
        return { commits: 0, completed: false };
      },
    );
  });

  it('moves to working as a pass starts, and to checking as each check starts', async () => {
    const save = saved();
    const times = minutes(9);
    const now = vi.fn(() => times.shift() ?? '');

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, now },
      async ({ trackPass, trackCheck }) => {
        await trackPass({ reason: 'first', prompt: 'Fix it.' }, async () => {
          expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'working' }));
        });
        await trackCheck({ command: 'npm test', number: 1, total: 2 });
        expect(save).toHaveBeenLastCalledWith(
          expect.objectContaining({ phase: 'checking', phaseDetail: 'npm test, 1 of 2' }),
        );
        await trackCheck({ command: 'npm run lint', number: 2, total: 2 });
        await trackPass({ reason: 'check-failed', prompt: 'Fix lint.' }, async () => {});
        return { commits: 1, completed: true };
      },
    );

    expect(tracked.record).toMatchObject({
      status: 'done',
      phase: 'working',
      phaseDetail: null,
      timeline: [
        { phase: 'setup', since: '2026-12-05T09:01:00.000Z' },
        { phase: 'working', since: '2026-12-05T09:02:00.000Z' },
        { phase: 'checking', since: '2026-12-05T09:04:00.000Z' },
        { phase: 'working', since: '2026-12-05T09:06:00.000Z' },
      ],
      waitingFor: null,
    });
  });

  it("saves the agent's activity at most once per interval", async () => {
    const save = saved();
    const times = [
      '2026-12-05T09:00:00.000Z',
      '2026-12-05T09:00:05.000Z',
      '2026-12-05T09:00:10.000Z',
      '2026-12-05T09:00:20.000Z',
      '2026-12-05T09:30:00.000Z',
    ];
    const now = vi.fn(() => times.shift() ?? '');

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, now },
      async ({ trackActivity }) => {
        trackActivity('Editing src/a.ts');
        trackActivity(null);
        trackActivity('Running npm test');
        return { commits: 0, completed: false };
      },
    );

    expect(save.mock.calls.map(([run]) => [run.lastActivityAt, run.activity])).toEqual([
      ['2026-12-05T09:00:00.000Z', null],
      ['2026-12-05T09:00:20.000Z', 'Running npm test'],
      ['2026-12-05T09:00:20.000Z', 'Running npm test'],
    ]);
    expect(tracked.record.activity).toBe('Running npm test');
  });

  it('saves the finished record after any activity save still writing', async () => {
    const done = vi.fn<(status: string) => void>();
    const save = vi.fn(async (run: RunRecord) => {
      await new Promise((resolve) => {
        setTimeout(resolve, run.finishedAt === null ? 5 : 0);
      });
      done(run.status);
    });
    const times = minutes(3);

    await trackRun(
      { record, save, signal: new AbortController().signal, now: () => times.shift() ?? '' },
      async ({ trackActivity }) => {
        trackActivity('Editing src/a.ts');
        return { commits: 0, completed: false };
      },
    );

    expect(done.mock.calls).toEqual([['running'], ['running'], ['incomplete']]);
  });
});
