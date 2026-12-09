import { BUILT_IN_DEFAULTS } from './constants.ts';
import { resolvePlan } from './resolve-plan.ts';
import { sandboxFor } from './sandbox-for.ts';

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
  ignoreBlockers: false,
  skipPreflight: false,
};

describe('resolvePlan', () => {
  it('falls back to the built-in defaults', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: {
        setup: [],
        beforeRun: [],
        afterRun: [],
        checks: [],
        copyToWorktree: [],
        env: {},
        defaults: {},
        triage: { trustedAuthors: [] },
        failFirst: true,
        testFiles: [],
        testCommand: null,
        notes: 'issue-and-pr' as const,
      },
    });

    expect(plan).toEqual({
      briefs: ['/w/a.md'],
      repo: '/w',
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      failFirst: null,
      ...BUILT_IN_DEFAULTS,
    });
  });

  it("runs the fail-first step with the project's test files and command", () => {
    const project = {
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: true,
      testFiles: ['**/*.test.ts'],
      testCommand: 'npm test -- {files}',
      notes: 'issue-and-pr' as const,
    };
    const machine = { defaults: {} };

    expect(resolvePlan({ cli, machine, project }).failFirst).toEqual({
      testFiles: ['**/*.test.ts'],
      testCommand: 'npm test -- {files}',
    });
    expect(
      resolvePlan({ cli, machine, project: { ...project, failFirst: false } }).failFirst,
    ).toBeNull();
  });

  it("runs with no time limit and in the platform's sandbox unless told otherwise", () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: {
        setup: [],
        beforeRun: [],
        afterRun: [],
        checks: [],
        copyToWorktree: [],
        env: {},
        defaults: {},
        triage: { trustedAuthors: [] },
        failFirst: true,
        testFiles: [],
        testCommand: null,
        notes: 'issue-and-pr' as const,
      },
    });

    expect(plan).toMatchObject({ budgetMs: null, sandbox: sandboxFor(process.platform) });
  });

  it('merges finished runs unless told not to, so agents never wait on a person', () => {
    const project = {
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: true,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
    };

    expect(resolvePlan({ cli, machine: { defaults: {} }, project }).merge).toBe(true);
    expect(resolvePlan({ cli, machine: { defaults: { merge: false } }, project }).merge).toBe(
      false,
    );
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { merge: false } },
        machine: { defaults: {} },
        project,
      }).merge,
    ).toBe(false);
  });

  it("reviews runs on the run's own model unless told otherwise", () => {
    const project = {
      setup: [],
      beforeRun: [],
      afterRun: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: true,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
    };
    const machine = { defaults: {} };

    expect(resolvePlan({ cli, machine, project })).toMatchObject({
      review: true,
      reviewModel: null,
    });
    expect(
      resolvePlan({
        cli,
        machine,
        project: { ...project, defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } },
      }),
    ).toMatchObject({ review: false, reviewModel: 'claude-sonnet-5-5' });
    expect(
      resolvePlan({ cli: { ...cli, overrides: { review: false } }, machine, project }).review,
    ).toBe(false);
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
      },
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
