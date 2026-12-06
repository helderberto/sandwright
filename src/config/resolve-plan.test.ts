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
};

describe('resolvePlan', () => {
  it('falls back to the built-in defaults', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: { setup: [], checks: [], copyToWorktree: [], env: {}, defaults: {} },
    });

    expect(plan).toEqual({
      briefs: ['/w/a.md'],
      repo: '/w',
      setup: [],
      checks: [],
      copyToWorktree: [],
      env: {},
      ...BUILT_IN_DEFAULTS,
    });
  });

  it("runs with no time limit and in the platform's sandbox unless told otherwise", () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: { setup: [], checks: [], copyToWorktree: [], env: {}, defaults: {} },
    });

    expect(plan).toMatchObject({ budgetMs: null, sandbox: sandboxFor(process.platform) });
  });

  it('lets the CLI beat the project, the project beat the machine', () => {
    const plan = resolvePlan({
      cli: { ...cli, overrides: { parallel: 5 } },
      machine: { defaults: { parallel: 3, model: 'machine-model', maxIterations: 7 } },
      project: {
        setup: ['npm ci'],
        checks: [],
        copyToWorktree: ['node_modules'],
        env: { CI: '1' },
        defaults: { parallel: 4, model: 'project-model' },
      },
    });

    expect(plan).toMatchObject({
      parallel: 5,
      model: 'project-model',
      maxIterations: 7,
      setup: ['npm ci'],
      checks: [],
      copyToWorktree: ['node_modules'],
      env: { CI: '1' },
    });
  });
});
