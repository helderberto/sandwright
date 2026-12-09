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
  fresh: false,
  ignoreBlockers: false,
  skipPreflight: false,
};

const noCommands = { setup: [], beforeRun: [], afterRun: [] };

describe('resolvePlan', () => {
  it('falls back to the built-in defaults', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: {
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
      },
      cores: 8,
    });

    expect(plan).toEqual({
      briefs: ['/w/a.md'],
      repo: '/w',
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: { VITEST_MAX_WORKERS: '8', JEST_WORKERS: '8' },
      failFirst: null,
      ...BUILT_IN_DEFAULTS,
    });
  });

  it('caps the test workers in the sandbox env, under the project env', () => {
    const project = {
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: { JEST_WORKERS: '1' },
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: false,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
    };

    expect(
      resolvePlan({ cli, machine: { defaults: {}, maxChecks: 2 }, project, cores: 8 }).env,
    ).toEqual({ VITEST_MAX_WORKERS: '4', JEST_WORKERS: '1' });
  });

  it("runs the fail-first step with the project's test files and command", () => {
    const project = {
      ...noCommands,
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

    expect(resolvePlan({ cli, machine, project, cores: 8 }).failFirst).toEqual({
      testFiles: ['**/*.test.ts'],
      testCommand: 'npm test -- {files}',
    });
    expect(
      resolvePlan({ cli, machine, project: { ...project, failFirst: false }, cores: 8 }).failFirst,
    ).toBeNull();
  });

  it("runs with no time limit and in the platform's sandbox unless told otherwise", () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: {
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
      },
      cores: 8,
    });

    expect(plan).toMatchObject({ budgetMs: null, sandbox: sandboxFor(process.platform) });
  });

  it('merges finished runs unless told not to, so agents never wait on a person', () => {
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
    };

    expect(resolvePlan({ cli, machine: { defaults: {} }, project, cores: 8 }).merge).toBe(true);
    expect(
      resolvePlan({ cli, machine: { defaults: { merge: false } }, project, cores: 8 }).merge,
    ).toBe(false);
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { merge: false } },
        machine: { defaults: {} },
        project,
        cores: 8,
      }).merge,
    ).toBe(false);
  });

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
    };
    const machine = { defaults: {} };

    expect(resolvePlan({ cli, machine, project, cores: 8 })).toMatchObject({
      review: true,
      reviewModel: null,
    });
    expect(
      resolvePlan({
        cli,
        machine,
        project: { ...project, defaults: { review: false, reviewModel: 'claude-sonnet-5-5' } },
        cores: 8,
      }),
    ).toMatchObject({ review: false, reviewModel: 'claude-sonnet-5-5' });
    expect(
      resolvePlan({ cli: { ...cli, overrides: { review: false } }, machine, project, cores: 8 })
        .review,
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
      cores: 8,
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
