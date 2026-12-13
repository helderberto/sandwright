import { DEFAULT_LABEL_NAMES } from '#/labels';
import { resolvePlan } from './resolve-plan.ts';

const cli = {
  briefs: ['/w/a.md'],
  repo: '/w',
  overrides: {},
  issues: null,
  keepAwake: null,
  branch: null,
  watch: false,
  pollMs: null,
  dailyBudgetMs: null,
  triage: false,
  pulls: null,
  adoptAny: false,
  fresh: false,
  ignoreBlockers: false,
  skipPreflight: false,
};

const noCommands = { setup: [], beforeRun: [], afterRun: [] };

describe('resolvePlan precedence', () => {
  it("reviews runs on the run's own model unless told otherwise", () => {
    const project = {
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: true,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
      labels: DEFAULT_LABEL_NAMES,
    };
    const machine = { defaults: {} };

    expect(
      resolvePlan({ cli, machine, project, size: { cpus: 8, memoryMb: 16_384 } }),
    ).toMatchObject({
      review: true,
      reviewModel: null,
    });
    expect(
      resolvePlan({
        cli,
        machine,
        project: { ...project, defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } },
        size: { cpus: 8, memoryMb: 16_384 },
      }),
    ).toMatchObject({ review: false, reviewModel: 'claude-sonnet-5-5' });
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { review: false } },
        machine,
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      }).review,
    ).toBe(false);
  });

  describe('the reviewer agent', () => {
    const project = {
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: true,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
      labels: DEFAULT_LABEL_NAMES,
    };

    it("is the run's own agent unless one is set", () => {
      const plan = resolvePlan({
        cli,
        machine: { defaults: {} },
        project: { ...project, defaults: { agent: 'codex', review: true } },
        size: { cpus: 8, memoryMb: 16_384 },
      });

      expect(plan).toMatchObject({ reviewAgent: 'codex', reviewModel: null });
    });

    it("reviews on the chosen agent, with that agent's default model", () => {
      const plan = resolvePlan({
        cli: { ...cli, overrides: { reviewAgent: 'codex' } },
        machine: { defaults: {} },
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      });

      expect(plan).toMatchObject({ review: true, reviewAgent: 'codex', reviewModel: '' });
    });

    it('keeps a review model the config sets', () => {
      const plan = resolvePlan({
        cli,
        machine: { defaults: { reviewAgent: 'codex', reviewModel: 'gpt-5.1' } },
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      });

      expect(plan).toMatchObject({ reviewAgent: 'codex', reviewModel: 'gpt-5.1' });
    });
  });

  it('lets the CLI beat the project, the project beat the machine', () => {
    const plan = resolvePlan({
      cli: { ...cli, overrides: { parallel: 5 } },
      machine: { defaults: { parallel: 3, model: 'machine-model', maxIterations: 7 } },
      project: {
        setup: ['npm ci'],
        beforeRun: [],
        afterRun: [],
        checks: [],
        copyToWorktree: ['node_modules'],
        env: { CI: '1' },
        defaults: { parallel: 4, model: 'project-model' },
        triage: { trustedAuthors: [] },
        failFirst: true,
        testFiles: [],
        testCommand: null,
        notes: 'issue-and-pr' as const,
        labels: DEFAULT_LABEL_NAMES,
      },
      size: { cpus: 8, memoryMb: 16_384 },
    });

    expect(plan).toMatchObject({
      parallel: 5,
      model: 'project-model',
      maxIterations: 7,
      setup: ['npm ci'],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: ['node_modules'],
      env: { CI: '1' },
    });
  });
});
