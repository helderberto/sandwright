import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

const plan = {
  repo: '/w/repo',
  maxIterations: 4,
  agent: 'claude-code',
  model: 'claude-opus-5-5',
  budgetMs: null,
  parallel: 1,
  merge: true,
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

describe('buildJob, review', () => {
  it("reviews on the run's own model when no review model is set", () => {
    expect(buildJob({ plan, brief: '/w/briefs/a.md', stamp: 's1', paths })).toMatchObject({
      review: true,
      reviewModel: 'claude-opus-5-5',
    });
  });

  it("takes the reviewer's agent from the plan, else the run's own", () => {
    const build = (reviewAgent?: 'codex') =>
      buildJob({
        plan: { ...plan, ...(reviewAgent === undefined ? {} : { reviewAgent }) },
        brief: '/w/briefs/a.md',
        stamp: 's1',
        paths,
      });

    expect(build('codex').reviewAgent).toBe('codex');
    expect(build().reviewAgent).toBe('claude-code');
  });

  it('takes the review setting and model from the plan', () => {
    expect(
      buildJob({
        plan: { ...plan, review: false, reviewModel: 'claude-sonnet-5-5' },
        brief: '/w/briefs/a.md',
        stamp: 's1',
        paths,
      }),
    ).toMatchObject({ review: false, reviewModel: 'claude-sonnet-5-5' });
  });
});
