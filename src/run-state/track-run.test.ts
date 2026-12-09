import type { RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { trackRun } from './track-run.ts';

const record: RunRecord = {
  ...runRecord(),
  id: 'sandwright-fix-login-s1',
  batchId: 's1',
  name: 'fix-login',
  branch: 'sandwright/fix-login-s1',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  sandbox: 'sandwright',
  maxIterations: 10,
  issue: null,
  status: 'queued',
  queuedAt: '2026-12-05T09:30:00.000Z',
  startedAt: null,
  finishedAt: null,
  commits: null,
  error: null,
  prUrl: null,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-s1.log',
  pid: 4242,
  issueUrl: null,
  base: null,
  batch: null,
  lineage: null,
  resume: null,
  origin: null,
  usage: null,
  resolvedAt: null,
  resolvedReason: null,
  resumesAt: null,
  currentPass: null,
  passes: [],
  phase: null,
  phaseSince: null,
  phaseDetail: null,
  timeline: [],
  lastActivityAt: null,
  activity: null,
  waitingFor: null,
  reviews: [],
  reviewModel: null,
  proposal: null,
  failFirst: null,
  handoff: null,
  note: null,
  diff: null,
};

const SETUP = {
  phase: 'setup',
  phaseSince: '2026-12-05T09:31:00.000Z',
  timeline: [{ phase: 'setup', since: '2026-12-05T09:31:00.000Z' }],
  lastActivityAt: '2026-12-05T09:31:00.000Z',
} as const;

const clock = () => {
  const times = [
    '2026-12-05T09:31:00.000Z',
    '2026-12-05T10:00:00.000Z',
    '2026-12-05T10:30:00.000Z',
  ];
  return vi.fn(() => times.shift() ?? '');
};

describe('trackRun', () => {
  it('saves the run as running, then as finished, and passes the outcome through', async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, now: clock() },
      async () => {
        expect(save).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'running' }));
        return { commits: 2, completed: true };
      },
    );

    expect(save.mock.calls.map(([saved]) => saved)).toEqual([
      {
        ...record,
        status: 'running',
        startedAt: '2026-12-05T09:31:00.000Z',
        ...SETUP,
      },
      tracked.record,
    ]);
    expect(tracked).toEqual({
      outcome: { commits: 2, completed: true },
      record: {
        ...record,
        status: 'done',
        startedAt: '2026-12-05T09:31:00.000Z',
        finishedAt: '2026-12-05T10:00:00.000Z',
        commits: 2,
        ...SETUP,
      },
    });
  });

  it('saves each pass as it starts and ends, and keeps them on the finished record', async () => {
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});
    const times = [1, 2, 3, 4, 5, 6].map((minute) => `2026-12-05T09:0${minute}:00.000Z`);
    const now = vi.fn(() => times.shift() ?? '');

    const tracked = await trackRun(
      { record, save, signal: new AbortController().signal, now },
      async ({ trackPass }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {
          expect(save).toHaveBeenLastCalledWith(
            expect.objectContaining({ status: 'running', currentPass: 1 }),
          );
        });
        await trackPass({ reason: 'check-failed', prompt: 'Fix the test.' }, async () => {});
        return { commits: 1, completed: true };
      },
    );

    expect(tracked.record).toMatchObject({
      status: 'done',
      currentPass: 2,
      passes: [
        {
          number: 1,
          reason: 'first',
          prompt: 'Fix the login.',
          startedAt: '2026-12-05T09:02:00.000Z',
          endedAt: '2026-12-05T09:03:00.000Z',
        },
        {
          number: 2,
          reason: 'check-failed',
          prompt: 'Fix the test.',
          startedAt: '2026-12-05T09:04:00.000Z',
          endedAt: '2026-12-05T09:05:00.000Z',
        },
      ],
    });
    expect(save).toHaveBeenCalledTimes(6);
  });

  it("ends a pass the run's error cut short, when the run ends", async () => {
    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal, now: clock() },
      async ({ trackPass }) =>
        trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {
          throw new Error('idle timeout');
        }),
    );

    expect(tracked.record).toMatchObject({
      status: 'failed',
      finishedAt: '2026-12-05T10:30:00.000Z',
      passes: [{ number: 1, endedAt: '2026-12-05T10:30:00.000Z' }],
    });
  });

  it("records a continued run's first pass as a continue", async () => {
    const tracked = await trackRun(
      {
        record: { ...record, lineage: { kind: 'continue', runId: 'sandwright-fix-login-s0' } },
        save: async () => {},
        signal: new AbortController().signal,
      },
      async ({ trackPass }) => {
        await trackPass({ reason: 'first', prompt: 'Fix the login.' }, async () => {});
        return { commits: 0, completed: false };
      },
    );

    expect(tracked.record.passes.map(({ reason }) => reason)).toEqual(['continue']);
  });

  it('turns a thrown error into a failed record and an Error outcome', async () => {
    const tracked = await trackRun(
      { record, save: async () => {}, signal: new AbortController().signal, now: clock() },
      async () => {
        throw new Error('setup failed');
      },
    );

    expect(tracked.outcome).toEqual(new Error('setup failed'));
    expect(tracked.record).toMatchObject({ status: 'failed', error: 'setup failed' });
  });

  it('records a run stopped by the batch signal', async () => {
    const controller = new AbortController();

    const tracked = await trackRun(
      { record, save: async () => {}, signal: controller.signal, now: clock() },
      async () => {
        controller.abort();
        throw new Error('Stopped with Ctrl-C');
      },
    );

    expect(tracked.record).toMatchObject({ status: 'stopped', error: 'Stopped with Ctrl-C' });
  });

  it('skips a run stopped before its turn came, saving it once as stopped', async () => {
    const controller = new AbortController();
    controller.abort(new Error('Stopped from sandwright stop'));
    const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});
    const run = vi.fn(async () => ({ commits: 1, completed: true }));

    const tracked = await trackRun({ record, save, signal: controller.signal, now: clock() }, run);

    expect(run).not.toHaveBeenCalled();
    expect(tracked.outcome).toEqual(new Error('Stopped from sandwright stop'));
    expect(tracked.record).toEqual({
      ...record,
      status: 'stopped',
      finishedAt: '2026-12-05T09:31:00.000Z',
      error: 'Stopped from sandwright stop',
    });
    expect(save.mock.calls).toEqual([[tracked.record]]);
  });
});
