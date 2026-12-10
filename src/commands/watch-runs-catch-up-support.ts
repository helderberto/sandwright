import { DEFAULT_LABEL_NAMES } from '#/labels';
import { createNotes } from '#/notes';
import { join } from 'node:path';
import { ExecError, type Exec } from '#/exec';
import type { Outcome, RunPlan, RunRecord } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import type { Slots } from '#/slots';
import { watchRuns } from './watch-runs.ts';

export const BRANCH = 'sandwright/11-sort-s1';

const pull = {
  number: 21,
  url: 'https://github.com/o/r/pull/21',
  headRefName: BRANCH,
  state: 'OPEN',
  isDraft: false,
  isCrossRepository: false,
  closingIssuesReferences: [{ number: 11 }],
};

const issue = {
  number: 11,
  title: 'Sort',
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
  url: 'https://github.com/o/r/issues/11',
};

// GitHub with one open sandwright pull request, and no ready issue.
export const gh: Exec = async (args) => {
  const [noun, verb] = args;
  if (noun === 'api') {
    return JSON.stringify({
      data: { repository: { pullRequest: { reviewThreads: { nodes: [] } } } },
    });
  }
  if (noun === 'issue') {
    return JSON.stringify(verb === 'list' ? [] : issue);
  }
  if (verb === 'list') {
    return JSON.stringify([pull]);
  }
  const fields = String(args.at(-1));
  if (fields === 'statusCheckRollup') {
    return JSON.stringify({ statusCheckRollup: [] });
  }
  return JSON.stringify(
    fields.startsWith('number')
      ? pull
      : { baseRefName: 'main', commits: [], files: [], statusCheckRollup: [], reviews: [] },
  );
};

// Host git where the pull request's branch conflicts with main on src/sort.ts.
export const git: Exec = async (args) => {
  const answers: Readonly<Record<string, string>> = {
    'symbolic-ref': 'refs/remotes/origin/main\n',
    'rev-parse': 'h1\n',
    'rev-list': '2\n',
  };
  if (args[0] === 'merge-tree') {
    throw new ExecError({ message: 'conflict', stdout: 'tree\nsrc/sort.ts\n', exitCode: 1 });
  }
  return answers[args[0] ?? ''] ?? '';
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

export const watchIn = ({
  tempDir,
  outcome,
  waits,
  slots = { dir: join(tempDir, 'slots'), max: 1 },
  tools = { gh, git },
}: {
  tempDir: string;
  outcome: Outcome;
  waits: number;
  slots?: Slots;
  tools?: { gh: Exec; git: Exec; records?: () => Promise<readonly RunRecord[]> };
}) => {
  const controller = new AbortController();
  const saved = new Map<string, RunRecord>();
  const save = vi.fn(async (record: RunRecord) => {
    saved.set(record.id, record);
  });
  const runner = vi.fn(async () => outcome);
  // Each wait lasts until a run finishes. The last one stops the watch.
  const sleep = vi.fn(async ({ signal }: { ms: number; signal: AbortSignal }) => {
    if (sleep.mock.calls.length >= waits) {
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
      batchId: '20261207-1000',
      pollMs: 1000,
      dailyBudgetMs: null,
      budget: null,
      log: vi.fn(),
      warn: vi.fn(),
      sleep,
    },
    context: {
      runner,
      updater: vi.fn(async () => {}),
      signal: controller.signal,
      save,
      controlDir: join(tempDir, 'control'),
      landing: {
        tools,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
        merge: false,
      },
      slots,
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
  return { done, runner, records: () => [...saved.values()] };
};
