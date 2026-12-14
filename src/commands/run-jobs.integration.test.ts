import { readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { writeStopRequest } from '#/actions';
import { queuedRecord } from '#/run-state';
import type { Job, RunContext, RunRecord } from '#/shared';
import type { Slots } from '#/slots';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

const since = '2026-12-05T09:30:00.000Z';

// A ceiling for a slow machine, not a timing assumption: each wait ends as soon as its condition holds.
const WAIT = { timeout: 10_000, interval: 5 };

const job = (name: string) =>
  ({
    name,
    repo: '/home/me/app',
    brief: `/home/me/app/.sandwright/briefs/${name}.md`,
    branch: `sandwright/${name}-20261205-0930`,
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    maxIterations: 10,
    logPath: `/home/me/.local/state/sandwright/logs/${name}-20261205-0930.log`,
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

const itemFor = (name: string) => ({
  job: job(name),
  record: queuedRecord({
    job: job(name),
    run: {
      batchId: '20261205-0930',
      pid: 4242,
      now: since,
      base: null,
      batch: null,
      lineage: null,
      resume: null,
      origin: 'brief',
    },
  }),
});

// Works until its signal aborts, like an agent in a sandbox.
const untilAborted = (_: Job, signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
  });

const untilConsumed = (dir: string) =>
  vi.waitFor(
    async () => expect((await readdir(dir)).filter((name) => name.endsWith('.json'))).toEqual([]),
    WAIT,
  );

const runIn = async ({
  dir,
  names,
  limit,
  runner,
  intervalMs = 5,
  slots = { dir: join(dir, 'slots'), max: null },
}: {
  dir: string;
  names: readonly string[];
  limit: number;
  intervalMs?: number;
  slots?: Slots;
  runner: (job: Job, context: RunContext) => Promise<{ commits: number; completed: boolean }>;
}) => {
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const tracked = await runJobs({
    items: names.map(itemFor),
    limit,
    signal: new AbortController().signal,
    runner,
    save,
    control: { dir, since, intervalMs },
    slots,
    pause: { path: join(dir, 'pauses', 'claude.json') },
  });
  return { tracked, saved: save.mock.calls.map(([record]) => record) };
};

describe('runJobs', () => {
  it('stops the one job a control request names, and lets the others finish', async ({
    tempDir,
  }) => {
    const control = join(tempDir, 'control');
    const runner = vi.fn(async (job: Job, { signal }: RunContext) => {
      if (job.name === 'stuck') {
        await writeStopRequest({
          dir: control,
          runId: 'sandwright-stuck-20261205-0930',
          now: new Date('2026-12-05T09:40:00.000Z'),
        });
        return untilAborted(job, signal);
      }
      return { commits: 1, completed: true };
    });

    const { tracked } = await runIn({ dir: control, names: ['stuck', 'quick'], limit: 2, runner });

    expect(tracked.map((run) => (run instanceof Error ? run : run.record.status))).toEqual([
      'stopped',
      'done',
    ]);
    expect(tracked[0]).toMatchObject({
      record: { error: 'Stopped with sandwright stop' },
    });
  });

  it('skips a queued job stopped before its turn, never starting it', async ({ tempDir }) => {
    const control = join(tempDir, 'control');
    const runner = vi.fn(async (job: Job, { signal }: RunContext) => {
      await writeStopRequest({
        dir: control,
        runId: 'sandwright-later-20261205-0930',
        now: new Date('2026-12-05T09:40:00.000Z'),
      });
      // The watcher deletes a request once it has acted on it: wait for that, not for a time.
      await untilConsumed(control);
      return signal.aborted ? untilAborted(job, signal) : { commits: 1, completed: true };
    });

    const { tracked, saved } = await runIn({
      dir: control,
      names: ['first', 'later'],
      limit: 1,
      runner,
    });

    expect(runner).toHaveBeenCalledTimes(1);
    expect(tracked[1]).toMatchObject({ record: { status: 'stopped', startedAt: null } });
    expect(saved.filter(({ id }) => id === 'sandwright-later-20261205-0930')).toMatchObject([
      { status: 'queued', waitingFor: { reason: 'parallel', limit: 1 } },
      { status: 'stopped', waitingFor: null },
    ]);
  });

  it('ends a whole batch as stopped when every run has a request, like stop --batch', async ({
    tempDir,
  }) => {
    const control = join(tempDir, 'control');
    const runner = vi.fn(async (job: Job, { signal }: RunContext) => {
      await Promise.all(
        ['sandwright-first-20261205-0930', 'sandwright-later-20261205-0930'].map((runId) =>
          writeStopRequest({ dir: control, runId, now: new Date('2026-12-05T09:40:00.000Z') }),
        ),
      );
      return untilAborted(job, signal);
    });

    const { tracked } = await runIn({
      dir: control,
      names: ['first', 'later'],
      limit: 1,
      runner,
    });

    expect(runner).toHaveBeenCalledTimes(1);
    expect(tracked).toMatchObject([
      { record: { status: 'stopped', error: 'Stopped with sandwright stop' } },
      { record: { status: 'stopped', startedAt: null } },
    ]);
  });

  it('skips a queued job whose request landed between polls', async ({ tempDir }) => {
    const control = join(tempDir, 'control');
    const runner = vi.fn(async () => {
      await writeStopRequest({
        dir: control,
        runId: 'sandwright-later-20261205-0930',
        now: new Date('2026-12-05T09:40:00.000Z'),
      });
      return { commits: 1, completed: true };
    });

    const { tracked } = await runIn({
      dir: control,
      names: ['first', 'later'],
      limit: 1,
      intervalMs: 60_000,
      runner,
    });

    expect(runner).toHaveBeenCalledTimes(1);
    expect(tracked[1]).toMatchObject({ record: { status: 'stopped', startedAt: null } });
  });

  it('keeps a job queued until a machine-wide slot frees up', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };
    const otherBatch = join(tempDir, '0.json');
    await writeFile(otherBatch, JSON.stringify({ pid: process.pid, runId: 'other' }));
    const runner = vi.fn(async () => ({ commits: 1, completed: true }));

    const run = runIn({ dir: join(tempDir, 'control'), names: ['waits'], limit: 2, runner, slots });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(runner).not.toHaveBeenCalled();
    await rm(otherBatch);
    const { tracked, saved } = await run;

    expect(runner).toHaveBeenCalledOnce();
    expect(tracked[0]).toMatchObject({ record: { status: 'done' } });
    expect(saved[0]).toMatchObject({
      status: 'queued',
      waitingFor: { reason: 'machine', limit: 1 },
    });
    await expect(readdir(tempDir)).resolves.not.toContain('0.json');
  });
});
