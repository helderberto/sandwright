import { join } from 'node:path';
import { queuedRecord } from '#/run-state';
import type { Job, RunContext, RunRecord } from '#/shared';
import { it } from '#/test-support';
import { runJobs } from './run-jobs.ts';

const since = '2026-12-07T09:30:00.000Z';

const job = {
  name: 'issue-12',
  repo: '/home/me/app',
  brief: '/home/me/app/.sandwright/issue-prompt.md',
  branch: 'sandwright/12-20261207-0930',
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  maxIterations: 10,
  logPath: '/home/me/.local/state/sandwright/logs/12-20261207-0930.log',
  skillsDir: null,
  claudeHome: '/home/me/.cache/sandwright/claude-home',
  toolchainMounts: [],
  setup: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  sandbox: 'sandwright',
  promptArgs: {},
  issue: { number: 12, title: 'Issue 12', areas: [] },
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
  failFirst: null,
} satisfies Job;

const record = queuedRecord({
  job,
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
});

const diff = {
  files: [{ path: 'a.ts', added: 1, removed: 0 }],
  added: 1,
  removed: 0,
  compareUrl: null,
};

describe('runJobs overlaps', () => {
  it('gives a runner the runs that change the same files as its run, read from the records', async ({
    tempDir,
  }) => {
    const seen = vi.fn();
    const runner = vi.fn(async (_: Job, context: RunContext) => {
      seen(await context.overlaps?.());
      return { commits: 1, completed: true };
    });
    const records: readonly RunRecord[] = [
      { ...record, status: 'running', startedAt: '2026-12-07T09:30:00.000Z', diff },
      { ...record, id: 'other', status: 'running', startedAt: '2026-12-07T09:00:00.000Z', diff },
    ];

    await runJobs({
      items: [{ job, record }],
      limit: 1,
      signal: new AbortController().signal,
      runner,
      save: async () => {},
      control: { dir: join(tempDir, 'control'), since, intervalMs: 5 },
      slots: { dir: join(tempDir, 'slots'), max: null },
      pause: { path: join(tempDir, 'pauses', 'claude.json') },
      readRecords: async () => records,
    });

    expect(seen).toHaveBeenCalledWith([
      { runId: record.id, other: 'other', otherLabel: '#12', files: ['a.ts'], later: true },
    ]);
  });
});
