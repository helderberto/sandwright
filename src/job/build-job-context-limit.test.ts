import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

describe('buildJob, the context limit', () => {
  const plan = {
    repo: '/w/repo',
    maxIterations: 4,
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    budgetMs: null,
    parallel: 1,
    merge: false,
    review: true,
    reviewModel: null,
    briefs: [],
    setup: [],
    beforeRun: [],
    afterRun: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'sandwright',
    failFirst: null,
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
  } as const;
  const paths = {
    skillsDir: null,
    claudeHome: '/h',
    logsDir: '/logs',
    toolchain: { env: {}, mounts: [] },
  };
  const job = (contextLimit?: { percent: number }) =>
    buildJob({
      plan: contextLimit === undefined ? plan : { ...plan, contextLimit },
      brief: '/w/a.md',
      stamp: 's',
      paths,
    });

  it("carries the plan's context limit", () => {
    expect(job({ percent: 70 }).contextLimit).toEqual({ percent: 70 });
  });

  it('leaves it off when the plan has none', () => {
    expect(job()).not.toHaveProperty('contextLimit');
  });
});

describe('buildJob, the agent caps', () => {
  it("carries the settings' caps", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 4,
      agent: 'claude-code',
      model: 'claude-opus-5-5',
      budgetMs: null,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      sandbox: 'sandwright',
      failFirst: null,
      labels: DEFAULT_LABEL_NAMES,
      settings: { ...DEFAULT_SETTINGS, agent: { maxTurns: 30, maxBudgetUsd: 2 } },
    } as const;
    const job = buildJob({
      plan,
      brief: '/w/a.md',
      stamp: 's',
      paths: {
        skillsDir: null,
        claudeHome: '/h',
        logsDir: '/logs',
        toolchain: { env: {}, mounts: [] },
      },
    });

    expect(job.agentLimits).toEqual({ maxTurns: 30, maxBudgetUsd: 2 });
  });
});
