import { join } from 'node:path';
import { queuedRecord } from '#/run-state';
import {
  PlanLimitError,
  type AgentName,
  type Job,
  type RunContext,
  type RunRecord,
} from '#/shared';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

// Far enough that the plan limit hands over, whatever the clock says.
const RESET = '2099-01-01T00:00:00.000Z';
const NOW = '2026-12-07T15:00:00.000Z';
const NOTE = 'Done: the form. Next: the tests.';

const job = {
  name: 'fix-login',
  repo: '/home/me/app',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  branch: 'sandwright/fix-login-20261207-1500',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261207-1500.log',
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
  earlier: { note: NOTE, ended: null, failedCheck: null, error: null },
  fallback: { agents: ['claude-code', 'codex'], afterMs: 30 * 60_000, onBlocked: false },
} satisfies Job;

const record = queuedRecord({
  job,
  run: {
    batchId: '20261207-1500',
    pid: 4242,
    now: NOW,
    base: null,
    batch: null,
    lineage: null,
    resume: null,
    origin: 'brief',
  },
});

// A fake runner per agent: each agent's pass stops at the plan limit, or finishes.
const runnerFor = (limited: readonly AgentName[]) =>
  vi.fn(async (ran: Job, context: RunContext) =>
    context.trackPass({ reason: 'first', prompt: ran.agent }, async () => {
      if (limited.includes(ran.agent)) {
        throw new PlanLimitError({ resetAt: RESET });
      }
      return { commits: 1, completed: true };
    }),
  );

const runFallback = ({
  dir,
  runner,
  hasLogin,
}: {
  dir: string;
  runner: ReturnType<typeof runnerFor>;
  hasLogin?: (agent: AgentName) => boolean;
}) => {
  const save = vi.fn<(saved: RunRecord) => Promise<void>>(async () => {});
  const done = runJobs({
    items: [{ job, record }],
    limit: 1,
    signal: new AbortController().signal,
    runner,
    save,
    control: { dir: join(dir, 'control'), since: NOW, intervalMs: 5 },
    slots: { dir: join(dir, 'slots'), max: null },
    pause: { path: join(dir, 'pauses', 'claude.json'), intervalMs: 60_000 },
    ...(hasLogin === undefined ? {} : { hasLogin }),
  });
  return { done };
};

describe('runJobs, the fallback chain', () => {
  it('carries a plan-limit stop on to the next agent, on the same branch, with the note', async ({
    tempDir,
  }) => {
    const runner = runnerFor(['claude-code']);

    const [result] = await runFallback({ dir: tempDir, runner }).done;

    expect(runner).toHaveBeenCalledTimes(2);
    expect(runner.mock.calls[1]?.[0]).toMatchObject({
      agent: 'codex',
      branch: job.branch,
      earlier: {
        note: NOTE,
        ended: 'handed-over',
        from: { agent: 'claude-code', reason: `its plan limit resets at ${RESET}` },
      },
    });
    expect(result).toMatchObject({
      record: {
        id: record.id,
        status: 'done',
        agent: 'codex',
        switches: [
          {
            from: 'claude-code',
            to: 'codex',
            reason: `its plan limit resets at ${RESET}`,
            afterPass: 1,
          },
        ],
        passes: [
          { number: 1, prompt: 'claude-code' },
          { number: 2, prompt: 'codex' },
        ],
      },
    });
  });

  it('leaves the run needing attention after the last agent in the chain', async ({ tempDir }) => {
    const runner = runnerFor(['claude-code', 'codex']);

    const [result] = await runFallback({ dir: tempDir, runner }).done;

    expect(runner).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      record: {
        status: 'failed',
        error: expect.stringContaining('No agent is left in the fallback chain'),
      },
    });
  });

  it('skips an agent without a login', async ({ tempDir }) => {
    const runner = runnerFor(['claude-code']);

    const [result] = await runFallback({
      dir: tempDir,
      runner,
      hasLogin: (agent) => agent !== 'codex',
    }).done;

    expect(runner).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ record: { status: 'failed', switches: [] } });
  });
});
