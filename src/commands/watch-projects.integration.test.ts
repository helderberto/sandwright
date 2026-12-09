import { DEFAULT_LABEL_NAMES } from '#/labels';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { setImmediate as tick } from 'node:timers/promises';
import { createNotes } from '#/notes';
import type { Runner, RunPlan } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { fakeExec, it } from '#/test-support';
import type { RunContext } from './run-items.ts';
import { watchProjects } from './watch-projects.ts';
import { watchRuns } from './watch-runs.ts';

const FIELDS = 'number,title,body,url,labels,blockedBy,parent';
const PULLS = `pr list --state open --limit 300 --json number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences`;

const issue = (number: number) => ({
  number,
  title: `Issue ${number}`,
  body: '',
  labels: [{ name: 'agent-ready' }],
  blockedBy: { nodes: [] },
  parent: null,
  url: `https://github.com/o/r/issues/${number}`,
});

const ghWith = (number: number) =>
  fakeExec({
    [`issue list --state open --limit 300 --json ${FIELDS}`]: JSON.stringify([issue(number)]),
    [`issue view ${number} --json ${FIELDS}`]: JSON.stringify(issue(number)),
    [PULLS]: '[]',
  });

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

// Every project's watch shares the machine: one agent at a time, and one stop.
const machine = ({ tempDir, runs }: { tempDir: string; runs: number }) => {
  const controller = new AbortController();
  const started = vi.fn();
  const finished = vi.fn();
  const atOnce = vi.fn<(count: number) => void>();
  const runner = vi.fn<Runner>(async () => {
    started();
    atOnce(started.mock.calls.length - finished.mock.calls.length);
    await tick();
    await tick();
    finished();
    if (finished.mock.calls.length === runs) {
      controller.abort(new Error('Stopped with Ctrl-C'));
    }
    return { commits: 0, completed: true };
  });
  const context = (repo: string, number: number): RunContext => ({
    runner,
    updater: vi.fn(async () => {}),
    signal: controller.signal,
    save: vi.fn(async () => {}),
    controlDir: join(tempDir, 'control'),
    landing: {
      tools: { gh: ghWith(number), git: fakeExec({}) },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: false,
    },
    slots: { dir: join(tempDir, 'slots'), max: 1, intervalMs: 5 },
    landed: vi.fn(),
    notes: createNotes({
      mode: 'off',
      tools: { gh: vi.fn(), git: vi.fn() },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      warn: vi.fn(),
    }),
    pause: { path: join(tempDir, 'pauses', 'claude.json') },
  });
  const start =
    (numbers: Readonly<Record<string, number>>) =>
    ({ repo }: { repo: string }) =>
      watchRuns({
        watch: {
          plan: plan(repo),
          paths: {
            skillsDir: null,
            claudeHome: join(tempDir, 'claude-home'),
            logsDir: join(tempDir, 'logs'),
            toolchain: { env: {}, mounts: [] },
          },
          batchId: '20261208-0900',
          pollMs: 60_000,
          dailyBudgetMs: null,
          budget: null,
          log: vi.fn(),
          warn: vi.fn(),
          sleep: ({ signal }) =>
            new Promise((resolve) => {
              signal.addEventListener('abort', () => resolve(), { once: true });
            }),
        },
        context: context(repo, numbers[repo] ?? 0),
      });
  return { start, runner, atOnce };
};

const project = (repo: string) => ({ repo, dailyBudgetMs: null, parallel: null });

describe('watchProjects', () => {
  it('runs a ready issue in each project, never more agents than maxAgents in all', async ({
    tempDir,
  }) => {
    const [app, api] = [join(tempDir, 'app'), join(tempDir, 'api')];
    await Promise.all([mkdir(app), mkdir(api)]);
    const { start, runner, atOnce } = machine({ tempDir, runs: 2 });

    await watchProjects({
      projects: [project(app), project(api)],
      start: start({ [app]: 7, [api]: 8 }),
      warn: vi.fn(),
    });

    expect(runner).toHaveBeenCalledTimes(2);
    expect(runner.mock.calls.map(([job]) => job.issue?.number).toSorted()).toEqual([7, 8]);
    expect(atOnce.mock.calls.map(([count]) => count)).toEqual([1, 1]);
  });

  it('reports a project whose repo is gone, and still runs the other', async ({ tempDir }) => {
    const [app, gone] = [join(tempDir, 'app'), join(tempDir, 'gone')];
    await mkdir(app);
    const { start, runner } = machine({ tempDir, runs: 1 });
    const warn = vi.fn();

    await watchProjects({
      projects: [project(gone), project(app)],
      start: start({ [app]: 7, [gone]: 9 }),
      warn,
    });

    expect(warn).toHaveBeenCalledWith(expect.stringContaining(gone));
    expect(runner.mock.calls.map(([job]) => job.issue?.number)).toEqual([7]);
  });

  it('reports a project whose watch fails, and keeps the others going', async ({ tempDir }) => {
    const [app, api] = [join(tempDir, 'app'), join(tempDir, 'api')];
    await Promise.all([mkdir(app), mkdir(api)]);
    const { start, runner } = machine({ tempDir, runs: 1 });
    const warn = vi.fn();

    await watchProjects({
      projects: [project(api), project(app)],
      start: async (watched) => {
        if (watched.repo === api) {
          throw new Error('gh: not logged in');
        }
        return start({ [app]: 7 })(watched);
      },
      warn,
    });

    expect(warn).toHaveBeenCalledWith(`${api}: gh: not logged in. Skipping it.`);
    expect(runner).toHaveBeenCalledTimes(1);
  });
});
