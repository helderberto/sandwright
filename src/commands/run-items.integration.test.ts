import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createNotes } from '#/notes';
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
  agent: 'claude-code',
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
  failFirst: null,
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
        updater: vi.fn(async () => {}),
        runner: async () => ({ commits: 0, completed: false }),
        signal: new AbortController().signal,
        save,
        controlDir: join(tempDir, 'control'),
        landing: {
          tools: { gh: fakeExec({}), git: fakeExec({}) },
          secrets: [],
          labels: DEFAULT_LABEL_NAMES,
          merge: false,
        },
        slots: { dir: join(tempDir, 'slots'), max: null },
        landed,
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

    expect(reports).toEqual([{ job, outcome: { commits: 0, completed: false } }]);
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: record.id, status: 'incomplete' }),
    );
    expect(landed).toHaveBeenCalledWith([record.id]);
  });

  it('ends an approved run with a proposal as done and not published, keeping the proposal', async ({
    tempDir,
  }) => {
    const issueJob = { ...job, issue: { number: 7, title: 'CI timeout' }, review: true };
    const proposal = 'Set `timeout-minutes: 30` in `.github/workflows/ci.yml`.';
    const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const git = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const record = queuedRecord({
      job: issueJob,
      run: {
        batchId: '20261205-0930',
        pid: 4242,
        now: since,
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'issue',
      },
    });

    const [report] = await runItems({
      items: [{ job: issueJob, record }],
      limit: 1,
      since,
      context: {
        updater: vi.fn(async () => {}),
        runner: async () => ({
          commits: 2,
          completed: true,
          reviews: [{ verdict: 'approve', findings: [] }],
          proposal,
        }),
        signal: new AbortController().signal,
        save,
        controlDir: join(tempDir, 'control'),
        landing: { tools: { gh, git }, secrets: [], labels: DEFAULT_LABEL_NAMES, merge: true },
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

    expect(report?.pr).toBeInstanceOf(Error);
    expect(gh).not.toHaveBeenCalled();
    expect(git.mock.calls.some(([args]) => args[0] === 'push')).toBe(false);
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({
        status: 'done',
        proposal,
        error: expect.stringMatching(/^Not published: it proposes a change to a guarded path/),
      }),
    );
  });

  it("keeps an issue run's running comment, and posts evidence when it can't go on", async ({
    tempDir,
  }) => {
    const issueJob = { ...job, issue: { number: 7, title: 'Fix login' } };
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async (args) =>
      args.includes('.id') && !args.includes('--paginate') ? '42' : '',
    );
    const git = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const record = queuedRecord({
      job: issueJob,
      run: {
        batchId: '20261205-0930',
        pid: 4242,
        now: since,
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'issue',
      },
    });

    await runItems({
      items: [{ job: issueJob, record }],
      limit: 1,
      since,
      context: {
        updater: vi.fn(async () => {}),
        runner: async () => ({ commits: 1, completed: false }),
        signal: new AbortController().signal,
        save: vi.fn(async () => {}),
        controlDir: join(tempDir, 'control'),
        landing: { tools: { gh, git }, secrets: [], labels: DEFAULT_LABEL_NAMES, merge: true },
        slots: { dir: join(tempDir, 'slots'), max: null },
        landed: vi.fn(),
        notes: createNotes({
          mode: 'issue-and-pr',
          tools: { gh, git },
          secrets: [],
          labels: DEFAULT_LABEL_NAMES,
          warn: vi.fn(),
        }),
        pause: { path: join(tempDir, 'pauses', 'claude.json') },
      },
    });

    const posted = gh.mock.calls
      .filter(([args]) => args.includes('.id') && !args.includes('--paginate'))
      .map(([args]) => args.find((arg) => arg.startsWith('body=')) ?? '');
    expect(posted).toEqual([
      expect.stringContaining('Working on this'),
      expect.stringContaining('### Why it stopped'),
    ]);
    expect(gh.mock.calls.some(([args]) => args.includes('PATCH'))).toBe(true);
  });
});
