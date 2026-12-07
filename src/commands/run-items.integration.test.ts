import { join } from 'node:path';
import { queuedRecord } from '#/run-state';
import type { Job, RunRecord } from '#/shared';
import { fakeExec, it } from '#/test-support';
import { runItems } from './run-items.ts';

const job = {
  name: 'fix-login',
  repo: '/home/me/app',
  brief: '/home/me/app/.sandwright/briefs/fix-login.md',
  branch: 'sandwright/fix-login-20261205-0930',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: '/home/me/.local/state/sandwright/logs/fix-login-20261205-0930.log',
  skillsDir: null,
  claudeHome: '/home/me/.cache/sandwright/claude-home',
  toolchainMounts: [],
  setup: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'bwrap',
  promptArgs: {},
  issue: null,
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
} satisfies Job;

const since = '2026-12-05T09:30:00.000Z';

describe('runItems', () => {
  it('runs each item, then reports its outcome', async ({ tempDir }) => {
    const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
    const landed = vi.fn();
    const record = queuedRecord({
      job,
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
    });

    const reports = await runItems({
      items: [{ job, record }],
      limit: 1,
      since,
      context: {
        runner: async () => ({ commits: 0, completed: false }),
        signal: new AbortController().signal,
        save,
        controlDir: join(tempDir, 'control'),
        landing: { tools: { gh: fakeExec({}), git: fakeExec({}) }, secrets: [], merge: false },
        slots: { dir: join(tempDir, 'slots'), max: null },
        landed,
        pause: { path: join(tempDir, 'pauses', 'claude.json') },
      },
    });

    expect(reports).toEqual([{ job, outcome: { commits: 0, completed: false } }]);
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: record.id, status: 'incomplete' }),
    );
    expect(landed).toHaveBeenCalledWith([record.id]);
  });
});
