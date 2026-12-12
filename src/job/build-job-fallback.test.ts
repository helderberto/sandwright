import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

describe('buildJob, the fallback chain', () => {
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
  const fallback = { agents: ['claude-code', 'codex'] as const, afterMs: 60_000, onBlocked: true };

  it("carries the plan's fallback chain", () => {
    expect(
      buildJob({ plan: { ...plan, fallback }, brief: '/w/a.md', stamp: 's', paths }).fallback,
    ).toEqual(fallback);
  });

  it('leaves it off when the plan has none', () => {
    expect(buildJob({ plan, brief: '/w/a.md', stamp: 's', paths })).not.toHaveProperty('fallback');
  });
});
