import { join } from 'node:path';
import { writeStopRequest } from '#/actions';
import { queuedRecord } from '#/run-state';
import type { Job, RunRecord } from '#/shared';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

const since = '2026-12-05T09:30:00.000Z';

const job = (name: string) =>
  ({
    name,
    repo: '/home/me/app',
    brief: `/home/me/app/.sandwright/briefs/${name}.md`,
    branch: `sandwright/${name}-20261205-0930`,
    model: 'claude-opus-5-5',
    maxIterations: 10,
    logPath: `/home/me/.local/state/sandwright/logs/${name}-20261205-0930.log`,
    skillsDir: null,
    claudeHome: '/home/me/.cache/sandwright/claude-home',
    toolchainMounts: [],
    setup: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'bwrap',
    promptArgs: {},
    issue: null,
  }) satisfies Job;

const itemFor = (name: string) => ({
  job: job(name),
  record: queuedRecord({
    job: job(name),
    run: { batchId: '20261205-0930', pid: 4242, now: since },
  }),
});

// Works until its signal aborts, like an agent in a sandbox.
const untilAborted = (_: Job, signal: AbortSignal) =>
  new Promise<never>((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
  });

const runIn = async ({
  dir,
  names,
  limit,
  runner,
}: {
  dir: string;
  names: readonly string[];
  limit: number;
  runner: (job: Job, signal: AbortSignal) => Promise<{ commits: number; completed: boolean }>;
}) => {
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const tracked = await runJobs({
    items: names.map(itemFor),
    limit,
    signal: new AbortController().signal,
    runner,
    save,
    control: { dir, since, intervalMs: 5 },
  });
  return { tracked, saved: save.mock.calls.map(([record]) => record) };
};

describe('runJobs', () => {
  it('stops the one job a control request names, and lets the others finish', async ({
    tempDir,
  }) => {
    const control = join(tempDir, 'control');
    const runner = vi.fn(async (job: Job, signal: AbortSignal) => {
      if (job.name === 'stuck') {
        setTimeout(() => {
          void writeStopRequest({
            dir: control,
            runId: 'sandwright-stuck-20261205-0930',
            now: new Date('2026-12-05T09:40:00.000Z'),
          });
        }, 10);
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
    const runner = vi.fn(async (job: Job, signal: AbortSignal) => {
      await writeStopRequest({
        dir: control,
        runId: 'sandwright-later-20261205-0930',
        now: new Date('2026-12-05T09:40:00.000Z'),
      });
      await new Promise((resolve) => setTimeout(resolve, 50));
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
    expect(saved.filter(({ id }) => id === 'sandwright-later-20261205-0930')).toHaveLength(1);
  });
});
