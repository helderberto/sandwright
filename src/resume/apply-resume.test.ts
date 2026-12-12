import { newBatch, type BatchFile } from '#/batches';
import { runRecord } from '#/test-support';
import { applyResume } from './apply-resume.ts';
import { STEP_TIMEOUT_MS } from './constants.ts';
import type { ResumeDeps, ResumePlan } from './types.ts';

const batch: BatchFile = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run', '--issues', '--watch'],
  options: { parallel: 2, merge: false, budgetMs: null, watch: true },
  runIds: [],
  resume: { count: 1, gapMs: 5 },
  now: '2026-12-05T09:30:00.000Z',
});

const started = runRecord({ id: 'sandwright-a', resume: null });
const queued = runRecord({ id: 'sandwright-b', resume: { count: 1, gapMs: 5 } });
const done = runRecord({ id: 'sandwright-c', status: 'done' });

const plan: ResumePlan = {
  batch,
  gapMs: 60_000,
  continue: [started],
  start: [queued],
  publish: [done],
  watch: true,
  left: [],
};

const fakeDeps = (overrides: Partial<ResumeDeps> = {}) => {
  const ok = { ok: true as const, message: 'started' };
  return {
    lockBatch: vi.fn(async (id: string) => `/locks/${id}`),
    unlockBatch: vi.fn(async () => {}),
    readBatch: vi.fn(async () => batch),
    markResumed: vi.fn(),
    continueRun: vi.fn(async () => ok),
    startRun: vi.fn(async () => ok),
    publish: vi.fn(async () => 'published'),
    startWatch: vi.fn(async () => ok),
    log: vi.fn(),
    ...overrides,
  } satisfies ResumeDeps;
};

describe('applyResume', () => {
  it('marks the batch resumed, then does each step with the next resume count', async () => {
    const deps = fakeDeps();

    expect(await applyResume([plan], deps)).toBe(0);

    expect(deps.markResumed).toHaveBeenCalledWith(batch.id);
    expect(deps.continueRun).toHaveBeenCalledWith({
      record: started,
      resume: { count: 1, gapMs: 60_000 },
    });
    expect(deps.startRun).toHaveBeenCalledWith({
      record: queued,
      resume: { count: 2, gapMs: 60_000 },
    });
    expect(deps.publish).toHaveBeenCalledWith({ record: done, merge: false });
    expect(deps.startWatch).toHaveBeenCalledWith({ batch, resume: { count: 2, gapMs: 60_000 } });
    expect(vi.mocked(deps.markResumed).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deps.continueRun).mock.invocationCallOrder[0] ?? 0,
    );
    expect(deps.unlockBatch).toHaveBeenCalledWith(`/locks/${batch.id}`);
  });

  it('does nothing for a batch another resume holds', async () => {
    const deps = fakeDeps({ lockBatch: vi.fn(async () => null) });

    await applyResume([plan], deps);

    expect(deps.markResumed).not.toHaveBeenCalled();
    expect(deps.continueRun).not.toHaveBeenCalled();
  });

  it('does nothing for a batch another resume finished meanwhile', async () => {
    const resumed = { ...batch, resumedAt: '2026-12-05T12:00:00.000Z' };
    const deps = fakeDeps({ readBatch: vi.fn(async () => resumed) });

    await applyResume([plan], deps);

    expect(deps.continueRun).not.toHaveBeenCalled();
    expect(deps.unlockBatch).toHaveBeenCalled();
  });

  it('reports a refused or failed step and goes on with the rest', async () => {
    const deps = fakeDeps({
      continueRun: vi.fn(async () => ({ ok: false as const, reason: 'branch gone' })),
      publish: vi.fn(async () => {
        throw new Error('push denied');
      }),
    });

    expect(await applyResume([plan], deps)).toBe(2);

    expect(deps.log).toHaveBeenCalledWith('  continue  sandwright-a: branch gone');
    expect(deps.log).toHaveBeenCalledWith('  publish   sandwright-c: push denied');
    expect(deps.startWatch).toHaveBeenCalled();
  });

  it('gives up on a step that never ends, so resume ends and the service goes on', async () => {
    vi.useFakeTimers();
    const deps = fakeDeps({ publish: vi.fn(() => new Promise<string>(() => {})) });

    const failed = applyResume([plan], deps);
    await vi.advanceTimersByTimeAsync(STEP_TIMEOUT_MS);

    expect(await failed).toBe(1);
    expect(deps.log).toHaveBeenCalledWith(
      '  publish   sandwright-c: still going after 120s. Resume goes on without it.',
    );
    expect(deps.startWatch).toHaveBeenCalled();
  });
});
