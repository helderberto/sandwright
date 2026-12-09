import { join } from 'node:path';
import { queuedRecord } from '#/run-state';
import type { Job, RunContext, RunRecord } from '#/shared';
import { PORT_RANGE_SIZE } from '#/slots';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

const since = '2026-12-05T09:30:00.000Z';

const job = (name: string): Job => ({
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
  beforeRun: ['createdb app_$SANDWRIGHT_SLOT'],
  afterRun: ['dropdb app_$SANDWRIGHT_SLOT'],
  checks: [],
  copyToWorktree: [],
  env: { KEEP: 'yes' },
  sandbox: 'sandwright',
  promptArgs: {},
  issue: null,
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
  failFirst: null,
});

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

const setup = (dir: string, runner: (job: Job, context: RunContext) => Promise<never>) => {
  const commands = vi.fn<(call: { command: string; env: Record<string, string> }) => void>();
  const shellFor =
    ({ env }: { cwd: string; env: Readonly<Record<string, string>> }) =>
    async (command: string) => {
      commands({ command, env: { ...env } });
    };
  const start = (names: readonly string[]) =>
    runJobs({
      items: names.map(itemFor),
      limit: names.length,
      signal: new AbortController().signal,
      runner,
      save: vi.fn<(record: RunRecord) => Promise<void>>(async () => {}),
      control: { dir: join(dir, 'control'), since },
      slots: { dir: join(dir, 'slots'), max: 2, intervalMs: 5 },
      pause: { path: join(dir, 'pauses', 'claude.json') },
      shellFor,
    });
  return { commands, start };
};

describe('runJobs slots', () => {
  it('gives two concurrent runs different slots and port ranges, kept beside the project env', async ({
    tempDir,
  }) => {
    const seen = vi.fn<(env: Readonly<Record<string, string>>) => void>();
    const bothIn = Promise.withResolvers<undefined>();
    const { start } = setup(tempDir, async ({ env }) => {
      seen(env);
      if (seen.mock.calls.length === 2) {
        bothIn.resolve(undefined);
      }
      await bothIn.promise;
      throw new Error('done');
    });

    await start(['a', 'b']);

    const [first, second] = seen.mock.calls.map(([env]) => env);
    expect(first).toMatchObject({ KEEP: 'yes' });
    expect(first?.SANDWRIGHT_SLOT).not.toBe(second?.SANDWRIGHT_SLOT);
    expect(first?.SANDWRIGHT_RUN_ID).not.toBe(second?.SANDWRIGHT_RUN_ID);
    expect(
      Math.abs(Number(first?.SANDWRIGHT_PORT_BASE) - Number(second?.SANDWRIGHT_PORT_BASE)),
    ).toBeGreaterThanOrEqual(PORT_RANGE_SIZE);
  });

  it('runs setup before the agent and teardown after, with the same env as the agent', async ({
    tempDir,
  }) => {
    const { commands, start } = setup(tempDir, async () => {
      commands({ command: 'agent', env: {} });
      throw new Error('failed');
    });

    await start(['a']);

    expect(commands.mock.calls.map(([{ command }]) => command)).toEqual([
      'createdb app_$SANDWRIGHT_SLOT',
      'agent',
      'dropdb app_$SANDWRIGHT_SLOT',
    ]);
    expect(commands.mock.calls[0]?.[0].env).toMatchObject({
      SANDWRIGHT_SLOT: '0',
      KEEP: 'yes',
    });
  });

  it('runs teardown after a run is stopped', async ({ tempDir }) => {
    const stop = new AbortController();
    const { commands } = setup(tempDir, async () => {
      throw new Error('unused');
    });
    const shellFor = () => async (command: string) => {
      commands({ command, env: {} });
    };

    await runJobs({
      items: [itemFor('a')],
      limit: 1,
      signal: stop.signal,
      runner: async (_job, { signal }) => {
        stop.abort(new Error('Stopped'));
        throw signal.reason;
      },
      save: async () => {},
      control: { dir: join(tempDir, 'control'), since },
      slots: { dir: join(tempDir, 'slots'), max: 1 },
      pause: { path: join(tempDir, 'pauses', 'claude.json') },
      shellFor,
    });

    expect(commands).toHaveBeenLastCalledWith(
      expect.objectContaining({ command: 'dropdb app_$SANDWRIGHT_SLOT' }),
    );
  });
});
