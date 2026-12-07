import type { RunRecord } from '#/shared';
import { trackRun } from './track-run.ts';

const record: RunRecord = {
  id: 'sandwright-fix-login-s1',
  batchId: 's1',
  name: 'fix-login',
  repo: '/home/me/app',
  branch: 'sandwright/fix-login-s1',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  model: 'claude-opus-5-5',
  sandbox: 'seatbelt',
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
  usage: null,
  resolvedAt: null,
  resolvedReason: null,
};

const clock = () => {
  const times = ['2026-12-05T09:31:00.000Z', '2026-12-05T10:00:00.000Z'];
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
      { ...record, status: 'running', startedAt: '2026-12-05T09:31:00.000Z' },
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
      },
    });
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
