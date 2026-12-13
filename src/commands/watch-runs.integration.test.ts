import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createNotes } from '#/notes';
import { join } from 'node:path';
import type { RunPlan, RunRecord } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { fakeExec, it, runRecord } from '#/test-support';
import { watchRuns } from './watch-runs.ts';

const FIELDS = 'number,title,body,url,labels,blockedBy,parent';
const PULLS = `pr list --state open --limit 300 --json number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences`;

const issue = {
  number: 7,
  title: 'Add watch',
  body: 'Keep going',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
  url: 'https://github.com/o/r/issues/7',
};

const plan = (repo: string): RunPlan => ({
  parallel: 2,
  budgetMs: null,
  sandbox: 'sandwright',
  maxIterations: 10,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  merge: false,
  review: false,
  reviewModel: null,
  failFirst: null,
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  briefs: [],
  repo,
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: [],
  copyToWorktree: [],
  env: {},
});

const watchIn = ({
  tempDir,
  gh,
  budget,
  git = fakeExec({}),
  records,
}: {
  tempDir: string;
  gh: ReturnType<typeof fakeExec>;
  budget?: AbortSignal;
  git?: ReturnType<typeof fakeExec>;
  records?: () => Promise<readonly RunRecord[]>;
}) => {
  const controller = new AbortController();
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const warn = vi.fn();
  const onNextCheck = vi.fn();
  const runner = vi.fn(async () => ({ commits: 0, completed: true }));
  // The first wait lasts until a run finishes. The second stops the watch.
  const sleep = vi.fn(async ({ signal }: { ms: number; signal: AbortSignal }) => {
    if (sleep.mock.calls.length > 1) {
      controller.abort(new Error('Stopped with Ctrl-C'));
      return;
    }
    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));
  });
  const done = watchRuns({
    watch: {
      plan: plan(tempDir),
      paths: {
        skillsDir: null,
        claudeHome: join(tempDir, 'claude-home'),
        logsDir: join(tempDir, 'logs'),
        toolchain: { env: {}, mounts: [] },
      },
      batchId: '20261206-1950',
      pollMs: 1000,
      dailyBudgetMs: null,
      budget: null,
      log: vi.fn(),
      warn,
      sleep,
      onNextCheck,
    },
    context: {
      runner,
      updater: vi.fn(async () => {}),
      signal: controller.signal,
      ...(budget === undefined ? {} : { budget }),
      save,
      controlDir: join(tempDir, 'control'),
      landing: {
        tools: { gh, git, ...(records === undefined ? {} : { records }) },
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
  return { done, save, warn, runner, onNextCheck };
};

describe('watchRuns', () => {
  it('runs each ready issue as part of the one watch batch', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue]),
      [PULLS]: '[]',
      [`issue view 7 --json ${FIELDS}`]: JSON.stringify(issue),
    });

    const { done, save, runner } = watchIn({ tempDir, gh });
    const reports = await done;

    expect(reports.map(({ job }) => job.issue)).toEqual([
      { number: 7, title: 'Add watch', url: 'https://github.com/o/r/issues/7', areas: [] },
    ]);
    expect(runner).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        batchId: '20261206-1950',
        issue: { number: 7, title: 'Add watch' },
        origin: 'watch',
      }),
    );
  });

  it('passes on when it checks next', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue]),
      [PULLS]: '[]',
      [`issue view 7 --json ${FIELDS}`]: JSON.stringify(issue),
    });

    const { done, onNextCheck } = watchIn({ tempDir, gh });
    await done;

    expect(onNextCheck).toHaveBeenCalledWith(expect.any(String));
  });

  it('warns about an issue it could not start, and keeps watching', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue]),
      [PULLS]: '[]',
    });

    const { done, warn, runner } = watchIn({ tempDir, gh });

    expect(await done).toEqual([]);
    expect(runner).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('#7'));
  });

  it('starts nothing once the budget has run out', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue]),
      [PULLS]: '[]',
      [`issue view 7 --json ${FIELDS}`]: JSON.stringify(issue),
    });

    const { done, runner } = watchIn({ tempDir, gh, budget: AbortSignal.abort() });

    expect(await done).toEqual([]);
    expect(runner).not.toHaveBeenCalled();
  });

  it('continues the branch an earlier run kept, as run --issues does', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue]),
      [PULLS]: '[]',
      [`issue view 7 --json ${FIELDS}`]: JSON.stringify(issue),
    });
    const kept = runRecord({
      id: 'earlier',
      repo: tempDir,
      branch: 'sandwright/7-add-watch-earlier',
      issue: { number: 7, title: 'Add watch' },
      status: 'stopped',
      error: 'Budget exceeded',
      commits: 3,
    });
    const git = fakeExec({
      'worktree list --porcelain': '',
      'symbolic-ref -q refs/remotes/origin/HEAD': 'refs/remotes/origin/main',
      [`rev-parse --verify -q refs/heads/${kept.branch}`]: 'abc',
      [`rev-list --count refs/remotes/origin/main..refs/heads/${kept.branch}`]: '3',
    });

    const { done } = watchIn({ tempDir, gh, git, records: async () => [kept] });
    const reports = await done;

    expect(reports.map(({ job }) => job.branch)).toEqual([kept.branch]);
  });
});
