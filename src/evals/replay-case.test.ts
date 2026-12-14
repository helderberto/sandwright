import { runRecord } from '#/test-support';
import { replayCase, type ReplayDeps } from './replay-case.ts';
import type { EvalCase } from './types.ts';

const frozen: EvalCase = {
  issue: { number: 12, title: 'Fix login', body: 'Login fails.' },
  base: { sha: 'abc123', branch: 'main' },
  outcome: { checksPassed: true, verdict: null, reworkPasses: 0, costUsd: null, durationMs: null },
  sourceRun: 'run-1',
};

const deps = (overrides: Partial<ReplayDeps> = {}): ReplayDeps => ({
  addWorktree: vi.fn().mockResolvedValue('/tmp/eval-12-1'),
  removeWorktree: vi.fn().mockResolvedValue(undefined),
  writeBrief: vi.fn().mockResolvedValue('/tmp/eval-12-1.md'),
  runBrief: vi.fn().mockResolvedValue(undefined),
  readRecord: vi.fn().mockResolvedValue(runRecord({ status: 'done', passes: [] })),
  ...overrides,
});

describe('replayCase', () => {
  it('replays the frozen issue at its base commit with no merge, then scores the run', async () => {
    const replayDeps = deps();
    const outcome = await replayCase({ case: frozen, trial: 1, deps: replayDeps });
    expect(replayDeps.addWorktree).toHaveBeenCalledWith({ sha: 'abc123', name: 'eval-12-1' });
    expect(replayDeps.writeBrief).toHaveBeenCalledWith({
      name: 'eval-12-1',
      text: '# Fix login\n\nLogin fails.\n',
    });
    expect(replayDeps.runBrief).toHaveBeenCalledWith({
      worktree: '/tmp/eval-12-1',
      brief: '/tmp/eval-12-1.md',
    });
    expect(replayDeps.readRecord).toHaveBeenCalledWith('/tmp/eval-12-1');
    expect(outcome.checksPassed).toBe(true);
  });

  it('counts a replay that left no run record as failed', async () => {
    const outcome = await replayCase({
      case: frozen,
      trial: 1,
      deps: deps({ readRecord: vi.fn().mockResolvedValue(null) }),
    });
    expect(outcome).toEqual({
      checksPassed: false,
      verdict: null,
      reworkPasses: 0,
      costUsd: null,
      durationMs: null,
    });
  });

  it('removes the throwaway worktree even when the run throws', async () => {
    const replayDeps = deps({ runBrief: vi.fn().mockRejectedValue(new Error('boom')) });
    await expect(replayCase({ case: frozen, trial: 2, deps: replayDeps })).rejects.toThrow('boom');
    expect(replayDeps.removeWorktree).toHaveBeenCalledWith('/tmp/eval-12-1');
  });
});
