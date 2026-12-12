import { agentNamed } from '#/agents';
import { PlanLimitError, type AgentName, type Job, type Outcome } from '#/shared';
import { runWithFallback } from './run-with-fallback.ts';

const NOW = new Date('2026-12-05T10:00:00.000Z');
const LATE = '2026-12-05T15:00:00.000Z';

const job: Job = {
  name: '7-fix',
  repo: '/home/me/app',
  brief: '/home/me/app/.sandwright/briefs/7-fix.md',
  branch: 'sandwright/7-fix',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: '/home/me/logs/7-fix.log',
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
  fallback: { agents: ['claude-code', 'codex'], afterMs: 30 * 60_000, onBlocked: true },
};

const done: Outcome = { commits: 1, completed: true };

const setup = ({ hasLogin = () => true }: { hasLogin?: (agent: AgentName) => boolean } = {}) => {
  const onSwitch = vi.fn(async () => {});
  const signal = new AbortController().signal;
  return { onSwitch, chain: { hasLogin, onSwitch, signal, now: () => NOW } };
};

// Each agent's attempt: a function of its job, so the test sees what each one got.
const byAgent =
  (results: Readonly<Partial<Record<AgentName, Outcome | Error>>>) =>
  async (current: Job, handOver: (error: unknown) => never) => {
    const result = results[current.agent];
    if (result instanceof Error) {
      return handOver(result);
    }
    return result ?? done;
  };

describe('runWithFallback', () => {
  it('runs the job alone without a chain', async () => {
    const { chain } = setup();
    const attempt = vi.fn(async () => done);

    await expect(
      runWithFallback({ job: { ...job, fallback: undefined }, chain }, attempt),
    ).resolves.toBe(done);
    expect(attempt).toHaveBeenCalledTimes(1);
  });

  it('hands a plan-limit stop to the next agent, on the same branch, with the note', async () => {
    const { chain, onSwitch } = setup();
    const attempt = vi.fn(
      byAgent({ 'claude-code': new PlanLimitError({ resetAt: LATE }), codex: done }),
    );

    await expect(runWithFallback({ job, chain }, attempt)).resolves.toBe(done);

    expect(attempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        agent: 'codex',
        model: agentNamed('codex').defaultModel,
        branch: 'sandwright/7-fix',
        earlier: {
          note: '',
          ended: 'handed-over',
          failedCheck: null,
          error: null,
          from: { agent: 'claude-code', reason: `its plan limit resets at ${LATE}` },
        },
      }),
      expect.any(Function),
    );
    expect(onSwitch).toHaveBeenCalledWith({
      from: 'claude-code',
      to: 'codex',
      reason: `its plan limit resets at ${LATE}`,
      model: agentNamed('codex').defaultModel,
    });
  });

  it('passes on what a blocked agent said it needs', async () => {
    const { chain } = setup();
    const attempt = vi.fn(
      byAgent({ 'claude-code': { commits: 0, completed: false, blocked: 'Needs a key.' } }),
    );

    await runWithFallback({ job, chain }, attempt);

    expect(attempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        agent: 'codex',
        earlier: expect.objectContaining({ error: 'Needs a key.' }),
      }),
      expect.any(Function),
    );
  });

  it('keeps the note the run carried', async () => {
    const { chain } = setup();
    const attempt = vi.fn(
      byAgent({ 'claude-code': new PlanLimitError({ resetAt: LATE }), codex: done }),
    );
    const earlier = { note: 'Next: tests.', ended: null, failedCheck: null, error: null };

    await runWithFallback({ job: { ...job, earlier }, chain }, attempt);

    expect(attempt).toHaveBeenLastCalledWith(
      expect.objectContaining({ earlier: expect.objectContaining({ note: 'Next: tests.' }) }),
      expect.any(Function),
    );
  });

  it('lets a plan limit within fallbackAfter through, for the run to pause', async () => {
    const { chain } = setup();
    const limit = new PlanLimitError({ resetAt: '2026-12-05T10:10:00.000Z' });

    await expect(runWithFallback({ job, chain }, byAgent({ 'claude-code': limit }))).rejects.toBe(
      limit,
    );
  });

  it('ends the run needing attention after the last agent in the chain', async () => {
    const { chain, onSwitch } = setup();
    const limit = new PlanLimitError({ resetAt: LATE });

    await expect(
      runWithFallback({ job, chain }, byAgent({ 'claude-code': limit, codex: limit })),
    ).rejects.toThrow(
      `codex stopped: its plan limit resets at ${LATE}. No agent is left in the fallback chain: claude-code, codex`,
    );
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });

  it('keeps a blocked outcome after the last agent, so the run stays blocked', async () => {
    const { chain } = setup({ hasLogin: (agent) => agent !== 'codex' });
    const blocked = { commits: 0, completed: false, blocked: 'Needs a key.' };

    await expect(
      runWithFallback({ job, chain }, byAgent({ 'claude-code': blocked })),
    ).resolves.toBe(blocked);
  });

  it('hands nothing over once the run is stopped', async () => {
    const controller = new AbortController();
    const { chain } = setup();
    const limit = new PlanLimitError({ resetAt: LATE });
    controller.abort();

    await expect(
      runWithFallback(
        { job, chain: { ...chain, signal: controller.signal } },
        byAgent({ 'claude-code': limit }),
      ),
    ).rejects.toBe(limit);
  });
});
