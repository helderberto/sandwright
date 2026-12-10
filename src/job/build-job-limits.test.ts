import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

describe('buildJob, the resource limits', () => {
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
  const job = (limits: { cpuQuota?: number; memoryMb?: number }) =>
    buildJob({ plan: { ...plan, ...limits }, brief: '/w/a.md', stamp: 's', paths });

  it("carries the plan's limits", () => {
    expect(job({ cpuQuota: 200, memoryMb: 4096 })).toMatchObject({
      cpuQuota: 200,
      memoryMb: 4096,
    });
  });

  it('leaves them off when the plan has none', () => {
    expect(job({})).not.toHaveProperty('cpuQuota');
    expect(job({})).not.toHaveProperty('memoryMb');
  });
});
