import { DEFAULT_LABEL_NAMES } from '#/labels';
import type { Exec } from '#/exec';
import type { Asker, RunPlan, SetupPaths } from '#/shared';
import { DEFAULT_SETTINGS } from '#/shared';
import { triagePass } from './triage-pass.ts';

const plan: RunPlan = {
  parallel: 2,
  budgetMs: null,
  sandbox: 'sandwright',
  maxIterations: 10,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  merge: true,
  review: false,
  reviewModel: null,
  failFirst: null,
  labels: DEFAULT_LABEL_NAMES,
  settings: DEFAULT_SETTINGS,
  briefs: [],
  repo: '/w/repo',
  setup: ['npm ci'],
  beforeRun: [],
  afterRun: [],
  checks: ['npm test'],
  copyToWorktree: ['node_modules'],
  env: {},
};

const paths: SetupPaths = {
  skillsDir: null,
  claudeHome: '/home/me/claude-home',
  logsDir: '/logs',
  toolchain: { env: {}, mounts: [] },
};

const LIST = JSON.stringify([
  { number: 4, title: 'Sort', body: 'B', labels: [], author: { login: 'me' }, comments: [] },
]);

describe('triagePass', () => {
  it("judges each issue on a throwaway branch, without the project's setup, then deletes it", async () => {
    const gh = vi.fn<Exec>(async (args) => (args[0] === 'repo' ? 'me' : LIST));
    const git = vi.fn<Exec>(async () => '');
    const asker = vi.fn<Asker>(
      async () => '<triage-decision>{"verdict":"ready","reason":"Clear"}</triage-decision>',
    );
    const log = vi.fn();

    const results = await triagePass({
      setup: { plan, paths, asker, signal: new AbortController().signal },
      tools: { gh, git, log },
      options: {
        trustedAuthors: [],
        labels: DEFAULT_LABEL_NAMES,
        dryRun: true,
        stamp: '20261206-1950',
      },
    });

    expect(results).toHaveLength(1);
    const job = asker.mock.calls[0]?.[0].job;
    expect(job).toMatchObject({
      branch: 'sandwright/triage-20261206-1950',
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
    });
    expect(git).toHaveBeenCalledWith(['branch', '-D', 'sandwright/triage-20261206-1950']);
    expect(log).toHaveBeenCalledWith('#4 Sort (by me): ready, label agent-ready. Clear');
  });
});
