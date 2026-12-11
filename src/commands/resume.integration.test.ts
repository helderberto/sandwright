import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createNotes } from '#/notes';
import { join } from 'node:path';
import { createActionDeps, type SpawnRunInput } from '#/actions';
import { newBatch, readBatch, trackBatch, writeBatchSync } from '#/batches';
import { resumeBatches } from '#/resume';
import { createSaveRecord, queuedRecord, writeRunRecord } from '#/run-state';
import type { Job, Outcome } from '#/shared';
import { fakeExec, it, runRecord, testLanding } from '#/test-support';
import { runItems } from './run-items.ts';

// No process has this pid: the batch's process was killed.
const DEAD_PID = 999_999_999;
const STAMP = '20261205-0930';
const now = '2026-12-05T09:30:00.000Z';

const job = (name: string): Job => ({
  name,
  repo: '/home/me/app',
  brief: `/home/me/app/.sandwright/briefs/${name}.md`,
  branch: `sandwright/${name}-${STAMP}`,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: `/logs/${name}.log`,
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
});

const dirsIn = (tempDir: string) => ({
  runsDir: join(tempDir, 'runs'),
  controlDir: join(tempDir, 'control'),
  logsDir: join(tempDir, 'logs'),
  batchesDir: join(tempDir, 'batches'),
  slotsDir: join(tempDir, 'slots'),
});

// A batch left as a killed process leaves it: one run done but not landed, one running, one queued.
const killedBatch = async (tempDir: string) => {
  const dirs = dirsIn(tempDir);
  const jobs = [job('done'), job('working'), job('waiting')];
  const items = jobs.map((j) => ({
    job: j,
    record: queuedRecord({
      job: j,
      run: {
        batchId: STAMP,
        pid: DEAD_PID,
        now,
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'brief',
      },
    }),
  }));
  const batch = trackBatch({
    dir: dirs.batchesDir,
    batch: newBatch({
      id: STAMP,
      pid: DEAD_PID,
      cwd: '/home/me/app',
      argv: ['run'],
      options: { parallel: 1, merge: false, budgetMs: null, watch: false },
      runIds: items.map(({ record }) => record.id),
      resume: null,
      now,
    }),
    warn: vi.fn(),
    now: () => now,
  });
  const save = batch.save(createSaveRecord({ dir: dirs.runsDir, warn: vi.fn() }));
  await Promise.all(items.map(({ record }) => save(record)));
  const controller = new AbortController();
  const runner = (j: Job) =>
    j.name === 'done'
      ? Promise.resolve<Outcome>({ commits: 1, completed: true })
      : new Promise<Outcome>((resolve) =>
          controller.signal.addEventListener('abort', () =>
            resolve({ commits: 0, completed: false }),
          ),
        );
  const running = runItems({
    items,
    limit: 1,
    since: now,
    context: {
      runner,
      updater: vi.fn(async () => {}),
      signal: controller.signal,
      save,
      controlDir: dirs.controlDir,
      landing: testLanding({ tools: { gh: fakeExec({}), git: fakeExec({}) }, merge: false }),
      slots: { dir: dirs.slotsDir, max: null },
      landed: batch.landed,
      notes: createNotes({
        mode: 'off',
        tools: { gh: vi.fn(), git: vi.fn() },
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        warn: vi.fn(),
      }),
      pause: { path: join(tempDir, 'pauses', 'claude.json') },
    },
  });
  await vi.waitFor(async () => {
    expect((await readBatch({ dir: dirs.batchesDir, id: STAMP }))?.tasks).toEqual([
      { runId: items[0]?.record.id, status: 'done' },
      { runId: items[1]?.record.id, status: 'running' },
      { runId: items[2]?.record.id, status: 'queued' },
    ]);
  });
  return { items, kill: () => controller.abort(), running };
};

const resumeIn = (tempDir: string) => {
  const dirs = dirsIn(tempDir);
  const spawned: SpawnRunInput[] = [];
  const publish = vi.fn(async () => 'published');
  const log = vi.fn();
  const git = fakeExec({
    [`rev-parse --verify -q refs/heads/sandwright/working-${STAMP}`]: 'abc\n',
    'worktree list --porcelain': '',
  });
  const actions = {
    ...createActionDeps(dirs),
    git: () => git,
    spawnRun: async (input: SpawnRunInput) => {
      spawned.splice(spawned.length, 0, input);
      return 5150;
    },
    awaitStart: async () => ({ kind: 'queued' as const }),
    inspectProcess: async () => ({ kind: 'gone' as const }),
    fileExists: () => true,
    now: () => new Date('2026-12-05T12:00:00.000Z'),
  };
  const base = { yes: true, confirm: null, listed: [], settle: async () => {} };
  const resume = () =>
    resumeBatches({ ...base, batchesDir: dirs.batchesDir, actions, publish, log });
  return { resume, spawned, publish, log };
};

describe('sandwright resume', () => {
  it('picks up a killed batch: continues, starts and publishes each run once', async ({
    tempDir,
  }) => {
    const { items, kill, running } = await killedBatch(tempDir);
    const fake = resumeIn(tempDir);

    expect(await fake.resume()).toBe(0);
    expect(await fake.resume()).toBe(0);

    expect(fake.spawned.map(({ argv }) => argv.includes('--branch'))).toEqual([true, false]);
    expect(fake.spawned[0]?.argv).toContain(`sandwright/working-${STAMP}`);
    expect(fake.spawned[1]?.argv).toContain('/home/me/app/.sandwright/briefs/waiting.md');
    expect(fake.spawned.map(({ env }) => env?.SANDWRIGHT_RESUME)).toEqual([
      '1:9000000',
      '1:9000000',
    ]);
    expect(fake.publish).toHaveBeenCalledTimes(1);
    expect(fake.publish).toHaveBeenCalledWith({
      record: expect.objectContaining({ id: items[0]?.record.id }),
      merge: false,
    });
    expect(fake.log).toHaveBeenLastCalledWith('Nothing to resume.');
    kill();
    await running;
  });

  it('leaves a batch you stopped alone', async ({ tempDir }) => {
    const dirs = dirsIn(tempDir);
    const record = runRecord({ id: 'sandwright-a', status: 'running', pid: DEAD_PID });
    await writeRunRecord({ dir: dirs.runsDir, record });
    writeBatchSync({
      dir: dirs.batchesDir,
      batch: {
        ...newBatch({
          id: STAMP,
          pid: DEAD_PID,
          cwd: '/home/me/app',
          argv: ['run'],
          options: { parallel: 1, merge: false, budgetMs: null, watch: true },
          runIds: [record.id],
          resume: null,
          now,
        }),
        stopped: true,
      },
    });
    const fake = resumeIn(tempDir);

    await fake.resume();

    expect(fake.spawned).toEqual([]);
    expect(fake.log).toHaveBeenCalledWith('Nothing to resume.');
  });
});
