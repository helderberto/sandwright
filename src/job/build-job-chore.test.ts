import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { buildJob } from './build-job.ts';

describe('buildJob, a chore', () => {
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
    failFirst: { testFiles: ['**/*.test.ts'], testCommand: 'npm test -- {files}' },
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
  } as const;
  const paths = {
    skillsDir: null,
    claudeHome: '/h',
    logsDir: '/logs',
    toolchain: { env: {}, mounts: [] },
  };
  const make = (chore: boolean) =>
    buildJob({ plan, brief: '/w/repo/chores/Lint Sweep.md', stamp: 's', paths, chore });

  it('is named after its brief, which its branch carries', () => {
    const job = make(true);

    expect(job.chore).toBe('lint-sweep');
    expect(job.branch).toBe(`${DEFAULT_SETTINGS.branchPrefix}lint-sweep-s`);
  });

  it('skips the fail-first step, as a chore adds no behaviour', () => {
    expect(make(true).failFirst).toBeNull();
  });

  it('is no chore by default', () => {
    expect(make(false).chore).toBeUndefined();
    expect(make(false).failFirst).not.toBeNull();
  });
});
