import { join } from 'node:path';
import { queuedRecord } from '#/run-state';
import type { Job, RunRecord } from '#/shared';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

const since = '2026-12-07T09:30:00.000Z';
const WAIT = { timeout: 10_000, interval: 5 };

const job = ({ number, areas }: { number: number; areas: readonly string[] }) =>
  ({
    name: `issue-${number}`,
    repo: '/home/me/app',
    brief: '/home/me/app/.sandwright/issue-prompt.md',
    branch: `sandwright/${number}-20261207-0930`,
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    maxIterations: 10,
    logPath: `/home/me/.local/state/sandwright/logs/${number}-20261207-0930.log`,
    skillsDir: null,
    claudeHome: '/home/me/.cache/sandwright/claude-home',
    toolchainMounts: [],
    setup: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'sandwright',
    promptArgs: {},
    issue: { number, title: `Issue ${number}`, areas },
    pull: null,
    review: false,
    reviewModel: 'claude-opus-5-5',
    failFirst: null,
  }) satisfies Job;

const itemFor = (issue: { number: number; areas: readonly string[] }) => ({
  job: job(issue),
  record: queuedRecord({
    job: job(issue),
    run: {
      batchId: '20261207-0930',
      pid: 4242,
      now: since,
      base: null,
      batch: null,
      lineage: null,
      resume: null,
      origin: 'issue',
    },
  }),
});

describe('runJobs areas', () => {
  it('runs one issue per area, lets another area take the free slot, then starts the next', async ({
    tempDir,
  }) => {
    const finishes = new Map(
      [119, 120, 121, 122].map((number) => [number, Promise.withResolvers<null>()]),
    );
    const runner = vi.fn(async (ran: Job) => {
      const number = ran.issue?.number ?? 0;
      await finishes.get(number)?.promise;
      return { commits: 1, completed: true };
    });
    const started = () => runner.mock.calls.map(([ran]) => ran.issue?.number ?? 0).toSorted();
    const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});

    const pending = runJobs({
      items: [
        itemFor({ number: 119, areas: ['dashboard'] }),
        itemFor({ number: 120, areas: ['dashboard'] }),
        itemFor({ number: 121, areas: ['hooks'] }),
        itemFor({ number: 122, areas: [] }),
      ],
      limit: 3,
      signal: new AbortController().signal,
      runner,
      save,
      control: { dir: join(tempDir, 'control'), since, intervalMs: 5 },
      slots: { dir: join(tempDir, 'slots'), max: null },
      pause: { path: join(tempDir, 'pauses', 'claude.json') },
    });

    await vi.waitFor(() => expect(started()).toEqual([119, 121, 122]), WAIT);
    finishes.get(122)?.resolve(null);
    await vi.waitFor(
      () =>
        expect(save).toHaveBeenCalledWith(
          expect.objectContaining({
            issue: expect.objectContaining({ number: 120 }),
            status: 'queued',
            waitingFor: { reason: 'area', area: 'dashboard', holder: 119 },
          }),
        ),
      WAIT,
    );
    expect(started()).toEqual([119, 121, 122]);

    finishes.get(119)?.resolve(null);
    await vi.waitFor(() => expect(started()).toEqual([119, 120, 121, 122]), WAIT);

    finishes.get(120)?.resolve(null);
    finishes.get(121)?.resolve(null);
    const tracked = await pending;
    expect(tracked.every((run) => !(run instanceof Error) && run.record.status === 'done')).toBe(
      true,
    );
  });

  it('holds a run while an open sandwright pull request holds its area, then starts it', async ({
    tempDir,
  }) => {
    const held = { reason: 'pull', area: 'dashboard', pull: 1010 } as const;
    const pullHold = vi
      .fn<() => Promise<typeof held | null>>()
      .mockResolvedValueOnce(held)
      .mockResolvedValue(null);
    const runner = vi.fn(async () => ({ commits: 1, completed: true }));
    const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});

    await runJobs({
      items: [itemFor({ number: 130, areas: ['dashboard'] })],
      limit: 1,
      signal: new AbortController().signal,
      runner,
      save,
      control: { dir: join(tempDir, 'control'), since, intervalMs: 5 },
      slots: { dir: join(tempDir, 'slots'), max: null },
      pause: { path: join(tempDir, 'pauses', 'claude.json') },
      pullHold,
      pullHoldMs: 5,
    });

    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'queued', waitingFor: held }),
    );
    expect(runner).toHaveBeenCalledTimes(1);
  });
});
