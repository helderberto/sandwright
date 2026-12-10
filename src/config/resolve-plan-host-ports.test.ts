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

describe('resolvePlan, host ports', () => {
  const project = {
    setup: [],
    beforeRun: [],
    afterRun: [],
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
  };
  const machine = { defaults: {} };

  it('opens the project host ports the machine allows, and none when unset', () => {
    const allowing = { defaults: {}, hostPorts: [5432] };
    const plan = resolvePlan({
      cli,
      machine: allowing,
      project: { ...project, hostPorts: [5432] },
    });

    expect(plan.hostPorts).toEqual([5432]);
    expect(plan).not.toHaveProperty('droppedHostPorts');
    expect(resolvePlan({ cli, machine: allowing, project })).not.toHaveProperty('hostPorts');
  });

  it('drops a project host port the machine does not allow, and says which', () => {
    const plan = resolvePlan({
      cli,
      machine,
      project: { ...project, hostPorts: [5432] },
    });

    expect(plan).not.toHaveProperty('hostPorts');
    expect(plan.droppedHostPorts).toEqual([5432]);
  });
});
