import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_SETTINGS } from '#/shared';
import { buildJob } from './build-job.ts';

describe('buildJob, network', () => {
  it('carries the network settings into the job', () => {
    const network = { allow: ['registry.npmjs.org'], mode: 'observe' } as const;
    const job = buildJob({
      plan: {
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
        settings: { ...DEFAULT_SETTINGS, network },
      },
      brief: '/w/repo/.sandwright/briefs/a.md',
      stamp: 's1',
      paths: {
        logsDir: '/logs',
        skillsDir: '/s',
        claudeHome: '/h',
        toolchain: { mounts: [], env: {} },
      },
    });

    expect(job.network).toEqual(network);
  });
});
