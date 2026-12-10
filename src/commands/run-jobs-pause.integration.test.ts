import { join } from 'node:path';
import { setImmediate as nextTick } from 'node:timers/promises';
import { writeStopRequest } from '#/actions';
import { queuedRecord } from '#/run-state';
import { PlanLimitError, type Job, type Outcome, type RunContext, type RunRecord } from '#/shared';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';
const NOW = new Date('2026-12-07T15:00:00.000Z');
const RESET = '2026-12-07T18:00:00.000Z';
const HOUR = 60 * 60 * 1000;

const job = ({ name, batch }: { name: string; batch: string }) =>
  ({
    name,
    repo: '/home/me/app',
    brief: `/home/me/app/.sandwright/briefs/${name}.md`,
    branch: `sandwright/${name}-${batch}`,
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    maxIterations: 10,
    logPath: `/home/me/.local/state/sandwright/logs/${name}-${batch}.log`,
    skillsDir: null,
    claudeHome: '/home/me/.cache/sandwright/claude-home',
    toolchainMounts: [],
    setup: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'sandwright',
    promptArgs: {},
    issue: null,
    pull: null,
    review: false,
    reviewModel: 'claude-opus-5-5',
    failFirst: null,
  }) satisfies Job;

const itemFor = ({ name, batch }: { name: string; batch: string }) => ({
  job: job({ name, batch }),
  record: queuedRecord({
    job: job({ name, batch }),
    run: {
      batchId: batch,
      pid: 4242,
      now: NOW.toISOString(),
      base: null,
      batch: null,
      lineage: null,
      resume: null,
      origin: 'brief',
    },
  }),
});

type Script = (call: number, context: RunContext) => Promise<Outcome>;

// Each job's runner answers from its script, by how many times it ran.
const scriptedRunner = (scripts: Readonly<Record<string, Script>>) => {
  const calls = new Map<string, number>();
  const runner = vi.fn(async (ran: Job, context: RunContext) => {
    const call = (calls.get(ran.name) ?? 0) + 1;
    calls.set(ran.name, call);
    return context.trackPass({ reason: 'first', prompt: ran.name }, () =>
      (scripts[ran.name] ?? (async () => ({ commits: 1, completed: true })))(call, context),
    );
  });
  return { runner, calls: (name: string) => calls.get(name) ?? 0 };
};

const limitOnce: Script = async (call) => {
  if (call === 1) {
    throw new PlanLimitError({ resetAt: RESET });
  }
  return { commits: 1, completed: true };
};

const batchRun = ({
  dir,
  batch,
  names,
  limit,
  runner,
  signal = new AbortController().signal,
}: {
  dir: string;
  batch: string;
  names: readonly string[];
  limit: number;
  runner: ReturnType<typeof scriptedRunner>['runner'];
  signal?: AbortSignal;
}) => {
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const done = runJobs({
    items: names.map((name) => itemFor({ name, batch })),
    limit,
    signal,
    runner,
    save,
    control: { dir: join(dir, 'control'), since: NOW.toISOString(), intervalMs: 5 },
    slots: { dir: join(dir, 'slots'), max: null },
    pause: { path: join(dir, 'pauses', 'claude.json'), intervalMs: 60_000 },
  });
  const last = (name: string) => save.mock.calls.map(([r]) => r).findLast((r) => r.name === name);
  return { done, last };
};

// One run that stops at the plan limit once, then finishes.
const limitedBatch = ({ dir, signal }: { dir: string; signal?: AbortSignal }) =>
  batchRun({
    dir,
    batch: '20261207-1500',
    names: ['limited'],
    limit: 1,
    runner: scriptedRunner({ limited: limitOnce }).runner,
    signal,
  });

// A waiting run reads the pause file for real, then sets its next fake timer. One advance can end
// before that timer exists, so keep advancing until the batch is done.
const finish = async (done: Promise<unknown>): Promise<void> => {
  if (!(await Promise.race([done.then(() => true), nextTick().then(() => false)]))) {
    await vi.advanceTimersByTimeAsync(60_000);
    await finish(done);
  }
};

const statuses = async (done: ReturnType<typeof batchRun>['done']) =>
  (await done).map((run) => (run instanceof Error ? run.message : run.record.status));

describe('runJobs at a plan limit', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: NOW });
  });

  it('pauses the running run, holds the queued one, and resumes both at the reset', async ({
    tempDir,
  }) => {
    const limited = Promise.withResolvers<undefined>();
    const quickStarted = Promise.withResolvers<undefined>();
    const { runner, calls } = scriptedRunner({
      // A run that starts after the pause began counts as through it, and clears it.
      limited: async (call, context) => (await quickStarted.promise, limitOnce(call, context)),
      quick: async () => {
        quickStarted.resolve(undefined);
        await limited.promise;
        return { commits: 1, completed: true };
      },
    });
    const batch = batchRun({
      dir: tempDir,
      batch: '20261207-1500',
      names: ['limited', 'quick', 'later'],
      limit: 2,
      runner,
    });

    await vi.waitFor(() => expect(batch.last('limited')?.status).toBe('paused'));
    limited.resolve(undefined);
    await vi.waitFor(() => expect(batch.last('quick')?.status).toBe('done'));
    expect(batch.last('limited')).toMatchObject({ resumesAt: RESET });
    expect(batch.last('later')).toMatchObject({ status: 'queued', startedAt: null });

    await vi.advanceTimersByTimeAsync(2 * HOUR);
    expect(batch.last('limited')?.status).toBe('paused');
    expect(calls('later')).toBe(0);

    await finish(batch.done);
    await expect(statuses(batch.done)).resolves.toEqual(['done', 'done', 'done']);
    expect(calls('limited')).toBe(2);
    expect(batch.last('limited')).toMatchObject({ resumesAt: null, passes: [{}, {}] });
    const limitedJobs = runner.mock.calls.map(([job]) => job).filter((j) => j.name === 'limited');
    expect(limitedJobs.map((job) => job.earlier?.ended)).toEqual([undefined, 'plan-limit']);
  });

  it('keeps a paused run paused past the idle limit, failing nothing', async ({ tempDir }) => {
    const batch = limitedBatch({ dir: tempDir });

    await vi.waitFor(() => expect(batch.last('limited')?.status).toBe('paused'));
    await vi.advanceTimersByTimeAsync(HOUR);

    expect(batch.last('limited')).toMatchObject({ status: 'paused', error: null });
    await finish(batch.done);
    await expect(statuses(batch.done)).resolves.toEqual(['done']);
  });

  it('ends a paused run as stopped on sandwright stop', async ({ tempDir }) => {
    const batch = limitedBatch({ dir: tempDir });
    await vi.waitFor(() => expect(batch.last('limited')?.status).toBe('paused'));

    await writeStopRequest({
      dir: join(tempDir, 'control'),
      runId: 'sandwright-limited-20261207-1500',
      now: new Date('2026-12-07T15:10:00.000Z'),
    });

    await expect(statuses(batch.done)).resolves.toEqual(['stopped']);
  });

  it('ends a paused run as stopped when the budget runs out', async ({ tempDir }) => {
    const budget = new AbortController();
    const batch = limitedBatch({ dir: tempDir, signal: budget.signal });
    await vi.waitFor(() => expect(batch.last('limited')?.status).toBe('paused'));

    budget.abort(new DOMException('Budget', 'TimeoutError'));

    await expect(batch.done).resolves.toMatchObject([
      { record: { status: 'stopped', error: 'Budget exceeded' } },
    ]);
  });

  it('shares the pause with another batch through the state file', async ({ tempDir }) => {
    const second = scriptedRunner({});
    const one = limitedBatch({ dir: tempDir });
    await vi.waitFor(() => expect(one.last('limited')?.status).toBe('paused'));

    const two = batchRun({
      dir: tempDir,
      batch: '20261207-1501',
      names: ['other'],
      limit: 1,
      runner: second.runner,
    });
    await vi.advanceTimersByTimeAsync(HOUR);
    expect(second.calls('other')).toBe(0);
    expect(two.last('other')).toBeUndefined();

    await finish(two.done);
    await expect(statuses(two.done)).resolves.toEqual(['done']);
    await expect(statuses(one.done)).resolves.toEqual(['done']);
  });
});
