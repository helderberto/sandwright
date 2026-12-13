import { DEFAULT_LABEL_NAMES } from '#/labels';
import { BUILT_IN_STACKS } from '#/stacks';
import { DEFAULT_SETTINGS } from '#/shared';
import { BUILT_IN_DEFAULTS } from './constants.ts';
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
        labels: DEFAULT_LABEL_NAMES,
      },
      size: { cpus: 8, memoryMb: 16_384 },
    });

    expect(plan).toEqual({
      stacks: BUILT_IN_STACKS,
      briefs: ['/w/a.md'],
      repo: '/w',
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: { VITEST_MAX_WORKERS: '8', JEST_WORKERS: '8' },
      failFirst: null,
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      ...BUILT_IN_DEFAULTS,
      reviewAgent: 'claude-code',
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
      labels: DEFAULT_LABEL_NAMES,
    };

    expect(
      resolvePlan({
        cli,
        machine: { defaults: {}, maxChecks: 2 },
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      }).env,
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
      labels: DEFAULT_LABEL_NAMES,
    };
    const machine = { defaults: {} };

    expect(
      resolvePlan({ cli, machine, project, size: { cpus: 8, memoryMb: 16_384 } }).failFirst,
    ).toEqual({
      testFiles: ['**/*.test.ts'],
      testCommand: 'npm test -- {files}',
    });
    expect(
      resolvePlan({
        cli,
        machine,
        project: { ...project, failFirst: false },
        size: { cpus: 8, memoryMb: 16_384 },
      }).failFirst,
    ).toBeNull();
  });

  it("runs with no time limit and in sandwright's sandbox unless told otherwise", () => {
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
        labels: DEFAULT_LABEL_NAMES,
      },
      size: { cpus: 8, memoryMb: 16_384 },
    });

    expect(plan).toMatchObject({ budgetMs: null, sandbox: 'sandwright' });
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
      labels: DEFAULT_LABEL_NAMES,
    };

    expect(
      resolvePlan({ cli, machine: { defaults: {} }, project, size: { cpus: 8, memoryMb: 16_384 } })
        .merge,
    ).toBe(true);
    expect(
      resolvePlan({
        cli,
        machine: { defaults: { merge: false } },
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      }).merge,
    ).toBe(false);
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { merge: false } },
        machine: { defaults: {} },
        project,
        size: { cpus: 8, memoryMb: 16_384 },
      }).merge,
    ).toBe(false);
  });

  it('resolves the settings: the project file over the machine file over the defaults', () => {
    const project = {
      ...noCommands,
      checks: [],
      copyToWorktree: [],
      env: {},
      defaults: {},
      triage: { trustedAuthors: [] },
      failFirst: false,
      testFiles: [],
      testCommand: null,
      notes: 'issue-and-pr' as const,
      labels: DEFAULT_LABEL_NAMES,
      settings: { 'merge.method': 'rebase' },
    };
    const machine = { defaults: {}, settings: { branchPrefix: 'ai/', 'merge.method': 'merge' } };

    expect(
      resolvePlan({ cli, machine, project, size: { cpus: 8, memoryMb: 16_384 } }).settings,
    ).toEqual({
      ...DEFAULT_SETTINGS,
      branchPrefix: 'ai/',
      merge: { method: 'rebase', deleteBranch: true },
    });
  });
});
