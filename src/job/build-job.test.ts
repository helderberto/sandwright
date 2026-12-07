import { batchStamp, branchFor, buildJob } from './build-job.ts';
import { NO_PUSH_GIT_ENV } from './constants.ts';

describe('branchFor', () => {
  it('names the branch after a name and a stamp', () => {
    expect(branchFor({ name: 'deep-ocean', stamp: '20261203-1015' })).toBe(
      'sandwright/deep-ocean-20261203-1015',
    );
  });
});

describe('batchStamp', () => {
  it('stamps a batch with its UTC minute', () => {
    expect(batchStamp(new Date('2026-12-03T10:15:42.123Z'))).toBe('20261203-1015');
  });
});

describe('buildJob', () => {
  it("describes one brief's run, including which sandbox to use", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 4,
      model: 'claude-opus-5-5',
      budgetMs: 1000,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: ['npm ci'],
      checks: [],
      copyToWorktree: ['node_modules'],
      env: { CI: '1' },
      sandbox: 'seatbelt',
    } as const;
    const paths = {
      skillsDir: '/s',
      claudeHome: '/h',
      logsDir: '/logs',
      toolchain: { env: {}, mounts: [] },
    };

    expect(buildJob({ plan, brief: '/w/briefs/a.md', stamp: 's1', paths })).toEqual({
      name: 'a',
      repo: '/w/repo',
      brief: '/w/briefs/a.md',
      branch: 'sandwright/a-s1',
      model: 'claude-opus-5-5',
      maxIterations: 4,
      logPath: '/logs/a-s1.log',
      skillsDir: '/s',
      claudeHome: '/h',
      setup: ['npm ci'],
      checks: [],
      copyToWorktree: ['node_modules'],
      env: { CI: '1', ...NO_PUSH_GIT_ENV },
      toolchainMounts: [],
      sandbox: 'seatbelt',
      promptArgs: {},
      issue: null,
      pull: null,
      review: true,
      reviewModel: 'claude-opus-5-5',
    });
  });

  it("works on an adopted pull request's own branch", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 1,
      model: 'm',
      budgetMs: null,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      sandbox: 'seatbelt',
    } as const;
    const paths = {
      skillsDir: '/s',
      claudeHome: '/h',
      logsDir: '/logs',
      toolchain: { env: {}, mounts: [] },
    };
    const pull = { number: 686, url: 'https://github.com/me/app/pull/686', branch: 'fix/sort' };

    expect(
      buildJob({
        plan,
        brief: '/p.md',
        stamp: 's2',
        paths,
        issue: { number: 670, title: 'Sort' },
        pull,
      }),
    ).toMatchObject({
      name: '670-sort',
      branch: 'fix/sort',
      logPath: '/logs/670-sort-s2.log',
      pull,
    });
  });

  it('names an issue run after its number and title, and passes its prompt values', () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 4,
      model: 'claude-opus-5-5',
      budgetMs: null,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      sandbox: 'seatbelt',
    } as const;
    const paths = {
      skillsDir: '/s',
      claudeHome: '/h',
      logsDir: '/logs',
      toolchain: { env: {}, mounts: [] },
    };
    const issue = { number: 670, title: 'Businesses sort in the API' };

    expect(
      buildJob({
        plan,
        brief: '/prompts/issue.md',
        stamp: 's1',
        paths,
        issue,
        promptArgs: { ISSUE_NUMBER: '670' },
      }),
    ).toMatchObject({
      name: '670-businesses-sort-in-the-api',
      brief: '/prompts/issue.md',
      branch: 'sandwright/670-businesses-sort-in-the-api-s1',
      logPath: '/logs/670-businesses-sort-in-the-api-s1.log',
      promptArgs: { ISSUE_NUMBER: '670' },
      issue,
    });
  });

  it("blocks git push, even when the project's env sets git config", () => {
    const plan = {
      repo: '/w/repo',
      maxIterations: 1,
      model: 'm',
      budgetMs: null,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: [],
      checks: [],
      copyToWorktree: [],
      env: { GIT_CONFIG_COUNT: '0' },
      sandbox: 'seatbelt',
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
      model: 'm',
      budgetMs: null,
      parallel: 1,
      merge: false,
      review: true,
      reviewModel: null,
      briefs: [],
      setup: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      sandbox: 'seatbelt',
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
