import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { buildJob } from './build-job.ts';

describe('buildJob, branchPrefix', () => {
  it('starts the branch with the configured prefix, and records it', () => {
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
      settings: { ...DEFAULT_SETTINGS, branchPrefix: 'ai/' },
    } as const;

    const job = buildJob({
      plan,
      brief: '/w/repo/.sandwright/briefs/a.md',
      stamp: 's1',
      paths: {
        logsDir: '/logs',
        skillsDir: '/s',
        claudeHome: '/h',
        toolchain: { mounts: [], env: {} },
      },
    });

    expect(job).toMatchObject({ branch: 'ai/a-s1', branchPrefix: 'ai/' });
  });
});
