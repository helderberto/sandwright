import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { buildJob } from './build-job.ts';

describe('buildJob, the fail-first step', () => {
  const failFirst = { testFiles: ['**/*.test.ts'], testCommand: 'npm test -- {files}' };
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
    failFirst,
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
  } as const;
  const paths = {
    skillsDir: null,
    claudeHome: '/h',
    logsDir: '/logs',
    toolchain: { env: {}, mounts: [] },
  };
  const job = (issue?: { number: number; title: string; refactor?: boolean }) =>
    buildJob({ plan, brief: '/w/a.md', stamp: 's', paths, ...(issue ? { issue } : {}) });

  it("runs with the plan's test files and command", () => {
    expect(job().failFirst).toEqual(failFirst);
    expect(job({ number: 1, title: 'Sort' }).failFirst).toEqual(failFirst);
  });

  it('is skipped for an issue labelled refactor, which should not change behaviour', () => {
    expect(job({ number: 1, title: 'Split', refactor: true }).failFirst).toBeNull();
  });

  it("carries the plan's evidence config, and none when it has none", () => {
    const evidence = { command: 'pnpm evidence', widths: [360], themes: ['light' as const] };

    expect(
      buildJob({ plan: { ...plan, evidence }, brief: '/w/a.md', stamp: 's', paths }).evidence,
    ).toEqual(evidence);
    expect(job()).not.toHaveProperty('evidence');
  });
});
