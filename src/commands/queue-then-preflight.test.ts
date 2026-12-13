import { RUN_STATUS, type RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import type { PreflightResult } from './preflight.ts';
import { queueThenPreflight } from './queue-then-preflight.ts';

const record = (id: string): RunRecord =>
  runRecord({
    id,
    status: RUN_STATUS.queued,
    startedAt: null,
    finishedAt: null,
    waitingFor: null,
    base: { branch: 'main', sha: 'abc' },
  });

const items = [{ record: record('a') }, { record: record('b') }];
const now = '2026-12-05T11:00:00.000Z';
const failure = { command: 'npm test', output: 'boom' };

const setup = ({ result, active = true }: { result: PreflightResult; active?: boolean }) => {
  const calls: string[] = [];
  const saved: RunRecord[] = [];
  const preflight = vi.fn(async (): Promise<PreflightResult> => {
    calls.push('preflight');
    return result;
  });
  const deps = {
    save: vi.fn(async (each: RunRecord) => {
      calls.push(`save:${each.waitingFor?.reason ?? each.status}`);
      saved.push(each);
    }),
    queued: vi.fn(async () => {
      calls.push('queued');
    }),
    preflight,
    end: vi.fn(),
    signal: new AbortController().signal,
    now: () => now,
  };
  if (!active) {
    return { deps: { ...deps, preflight: null }, preflight, calls, saved };
  }
  return { deps, preflight, calls, saved };
};

describe('queueThenPreflight', () => {
  it('saves the runs as waiting for the preflight and frees the start lock before it runs', async () => {
    const { deps, calls } = setup({ result: { passed: true } });

    await queueThenPreflight({ items, deps });

    expect(calls).toEqual([
      'save:preflight',
      'save:preflight',
      'queued',
      'preflight',
      'save:queued',
      'save:queued',
    ]);
  });

  it('clears the wait once the preflight passes, and starts the runs', async () => {
    const { deps, saved } = setup({ result: { passed: true } });

    await expect(queueThenPreflight({ items, deps })).resolves.toBe(true);

    expect(saved.slice(-2).map((each) => each.waitingFor)).toEqual([null, null]);
    expect(deps.end).not.toHaveBeenCalled();
  });

  it('ends every run as failed, and the batch, when the preflight fails', async () => {
    const { deps, saved } = setup({
      result: { passed: false, failure, logPath: '/logs/preflight.log' },
    });

    await expect(queueThenPreflight({ items, deps })).resolves.toBe(false);

    const ended = saved.slice(-2);
    expect(ended.map((each) => each.status)).toEqual([RUN_STATUS.failed, RUN_STATUS.failed]);
    expect(ended[0]).toMatchObject({ finishedAt: now, waitingFor: null });
    expect(ended[0]?.error).toBe(
      "`npm test` fails on the base branch main, so the run didn't start. Fix it on the base branch, or continue with --skip-preflight. Preflight log: /logs/preflight.log",
    );
    expect(deps.end).toHaveBeenCalledOnce();
  });

  it('leaves the records alone when the batch was stopped during the preflight', async () => {
    const controller = new AbortController();
    const { deps, preflight, saved } = setup({
      result: { passed: false, failure, logPath: '/l.log' },
    });
    preflight.mockImplementation(async () => {
      controller.abort();
      return { passed: false, failure, logPath: '/l.log' };
    });

    await expect(
      queueThenPreflight({ items, deps: { ...deps, signal: controller.signal } }),
    ).resolves.toBe(false);

    expect(saved.map((each) => each.status)).toEqual([RUN_STATUS.queued, RUN_STATUS.queued]);
    expect(deps.end).toHaveBeenCalledOnce();
  });

  it('ends the batch as stopped, saving nothing more, when the preflight was aborted', async () => {
    const { deps, saved } = setup({ result: { passed: false, aborted: true } });

    await expect(queueThenPreflight({ items, deps })).resolves.toBe(false);

    expect(saved.map((each) => each.status)).toEqual([RUN_STATUS.queued, RUN_STATUS.queued]);
    expect(deps.end).toHaveBeenCalledOnce();
  });

  it('queues the runs without a wait or a check when there is no preflight', async () => {
    const { deps, calls, saved } = setup({ result: { passed: true }, active: false });

    await expect(queueThenPreflight({ items, deps })).resolves.toBe(true);

    expect(calls).toEqual(['save:queued', 'save:queued', 'queued']);
    expect(saved.every((each) => each.waitingFor === null)).toBe(true);
  });
});
