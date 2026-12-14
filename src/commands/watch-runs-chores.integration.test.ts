import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createNotes } from '#/notes';
import { join } from 'node:path';
import type { RunPlan, RunRecord } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { fakeExec, it } from '#/test-support';
import { watchRuns } from './watch-runs.ts';

const FIELDS = 'number,title,body,url,labels,blockedBy,parent';
const PULLS = `pr list --state open --limit 300 --json number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences`;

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
  idle = false,
}: {
  tempDir: string;
  gh: ReturnType<typeof fakeExec>;
  budget?: AbortSignal;
  git?: ReturnType<typeof fakeExec>;
  // Nothing is running, so the first wait ends the watch.
  idle?: boolean;
}) => {
  const controller = new AbortController();
  const saved: RunRecord[] = [];
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async (record) => {
    saved.push(record);
  });
  const warn = vi.fn();
  const onNextCheck = vi.fn();
  const runner = vi.fn(async () => ({ commits: 0, completed: true }));
  // The first wait lasts until a run finishes. The second stops the watch.
  const sleep = vi.fn(async ({ signal }: { ms: number; signal: AbortSignal }) => {
    if (idle || sleep.mock.calls.length > 1) {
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
      chores: [{ every: 'daily', brief: 'chores/deps.md' }],
    },
    context: {
      runner,
      updater: vi.fn(async () => {}),
      signal: controller.signal,
      ...(budget === undefined ? {} : { budget }),
      save,
      controlDir: join(tempDir, 'control'),
      landing: {
        tools: { gh, git, records: async () => saved },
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

describe('watchRuns, chores', () => {
  it('runs a due chore as a brief run, once per period', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: '[]',
      [PULLS]: '[]',
      'pr list --state open --label chore --json headRefName --limit 100': '[]',
    });

    const { done, save, runner } = watchIn({ tempDir, gh });
    const reports = await done;

    expect(runner).toHaveBeenCalledTimes(1);
    expect(reports).toHaveLength(1);
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        brief: join(tempDir, 'chores/deps.md'),
        issue: null,
        origin: 'watch',
      }),
    );
  });

  it('skips the chore while its pull request is open', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: '[]',
      [PULLS]: '[]',
      'pr list --state open --label chore --json headRefName --limit 100': JSON.stringify([
        { headRefName: 'sandwright/deps-20260310-0900' },
      ]),
    });

    const { done, runner } = watchIn({ tempDir, gh, idle: true });

    expect(await done).toEqual([]);
    expect(runner).not.toHaveBeenCalled();
  });

  it('starts no chore once the budget has run out', async ({ tempDir }) => {
    const gh = fakeExec({
      [`issue list --state open --limit 300 --json ${FIELDS}`]: '[]',
      [PULLS]: '[]',
      'pr list --state open --label chore --json headRefName --limit 100': '[]',
    });

    const { done, runner } = watchIn({ tempDir, gh, budget: AbortSignal.abort() });

    expect(await done).toEqual([]);
    expect(runner).not.toHaveBeenCalled();
  });
});
