import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

const plan = {
  repo: '/w/repo',
  maxIterations: 4,
  agent: 'claude-code',
  model: 'big',
  budgetMs: null,
  parallel: 1,
  merge: true,
  review: false,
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

const build = (settings: Partial<typeof DEFAULT_SETTINGS>, labels?: readonly string[]) =>
  buildJob({
    plan: { ...plan, settings: { ...DEFAULT_SETTINGS, ...settings } },
    brief: '/w/briefs/a.md',
    stamp: 's1',
    paths,
    ...(labels === undefined ? {} : { labels }),
  });

describe('buildJob, routes', () => {
  it('keeps the plan agent and model when no route matches', () => {
    expect(build({ routes: [{ label: 'docs', model: 'small' }] }, ['bug'])).toMatchObject({
      agent: 'claude-code',
      model: 'big',
    });
  });

  it("runs on the matching route's model", () => {
    expect(build({ routes: [{ label: 'docs', model: 'small' }] }, ['docs'])).toMatchObject({
      agent: 'claude-code',
      model: 'small',
    });
  });

  it("runs on the matching route's agent", () => {
    expect(build({ routes: [{ size: 'large', agent: 'codex' }] }, ['size:large']).agent).toBe(
      'codex',
    );
  });

  it('keeps the default for a run without labels', () => {
    expect(build({ routes: [{ label: 'docs', model: 'small' }] })).toMatchObject({ model: 'big' });
  });

  it('reviews on the plan model when the routed agent is the same', () => {
    expect(build({ routes: [{ label: 'docs', model: 'small' }] }, ['docs'])).toMatchObject({
      reviewModel: 'big',
    });
  });
});

describe('buildJob, escalate', () => {
  it('has no steps by default', () => {
    expect(build({}).escalate).toBeUndefined();
  });

  it('resolves each step from the run it follows, routed or not', () => {
    const job = build(
      {
        routes: [{ label: 'docs', model: 'small' }],
        escalate: [{ model: 'mid' }, { model: 'big' }],
      },
      ['docs'],
    );
    expect(job.escalate).toEqual([
      { agent: 'claude-code', model: 'mid' },
      { agent: 'claude-code', model: 'big' },
    ]);
  });
});
