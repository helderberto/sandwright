import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';
import { NO_PUSH_GIT_ENV } from './constants.ts';

describe('buildJob, the env', () => {
  it("blocks git push, even when the project's env sets git config", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 1,
      agent: 'claude-code',
      model: 'm',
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
      env: { GIT_CONFIG_COUNT: '0' },
      sandbox: 'sandwright',
      failFirst: null,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
    } as const;
    const paths = {
      skillsDir: '/s',
      claudeHome: '/h',
      logsDir: '/logs',
      toolchain: { env: {}, mounts: [] },
    };

    expect(buildJob({ plan, brief: '/w/a.md', stamp: 's', paths }).env).toEqual(NO_PUSH_GIT_ENV);
  });

  it('lets the sandbox reach the version manager that installed the toolchain', () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 1,
      agent: 'claude-code',
      model: 'm',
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
      skillsDir: '/s',
      claudeHome: '/h',
      logsDir: '/logs',
      toolchain: { env: { ASDF_DATA_DIR: '/a' }, mounts: ['/a'] },
    };

    const job = buildJob({ plan, brief: '/w/a.md', stamp: 's', paths });

    expect(job.env).toEqual({ ASDF_DATA_DIR: '/a', ...NO_PUSH_GIT_ENV });
    expect(job.toolchainMounts).toEqual(['/a']);
  });
});
