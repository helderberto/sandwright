import { DEFAULT_LABEL_NAMES } from '#/labels';
import { join } from 'node:path';
import { readFlaky } from '#/flaky';
import { createNotes } from '#/notes';
import { queuedRecord } from '#/run-state';
import { FLAKY_HOW, type Job, DEFAULT_SETTINGS } from '#/shared';
import { fakeExec, it } from '#/test-support';
import { runItems } from './run-items.ts';

const job = {
  name: 'fix-login',
  agent: 'claude-code',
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
  sandbox: 'sandwright',
  promptArgs: {},
  issue: null,
  pull: null,
  review: false,
  reviewModel: 'claude-opus-5-5',
  failFirst: null,
} satisfies Job;

const since = '2026-12-05T09:30:00.000Z';
const flaky = [{ file: 'src/a.test.ts', how: FLAKY_HOW.passedAlone }];

describe('runItems, flaky tests', () => {
  it("records the flaky tests a run went past in the project's list", async ({ tempDir }) => {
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
    const controlDir = join(tempDir, 'control');

    await runItems({
      items: [{ job, record }],
      limit: 1,
      since,
      context: {
        updater: vi.fn(async () => {}),
        runner: async () => ({ commits: 1, completed: true, flaky }),
        signal: new AbortController().signal,
        save: vi.fn(async () => {}),
        controlDir,
        landing: {
          tools: { gh: fakeExec({}), git: fakeExec({}) },
          secrets: [],
          labels: DEFAULT_LABEL_NAMES,
          settings: DEFAULT_SETTINGS,
          merge: false,
        },
        slots: { dir: join(tempDir, 'slots'), max: null },
        landed: vi.fn(),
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

    const list = await readFlaky({ dir: controlDir, repo: job.repo });
    expect(list['src/a.test.ts']?.sightings).toEqual([
      { runId: record.id, branch: job.branch, how: FLAKY_HOW.passedAlone },
    ]);
  });
});
