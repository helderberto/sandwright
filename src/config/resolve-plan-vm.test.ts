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

describe('resolvePlan, VM mode', () => {
  it('turns it on when the machine allows it and the project asks', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {}, vm: true },
      project: { ...project, vm: true },
    });
    expect(plan.vm).toBe(true);
    expect(plan).not.toHaveProperty('droppedVm');
  });

  it('turns it on for a project that did not ask when the machine says always', () => {
    expect(resolvePlan({ cli, machine: { defaults: {}, vm: 'always' }, project }).vm).toBe(true);
  });

  it('leaves it off, and says so, when the project asks and the machine does not allow it', () => {
    const plan = resolvePlan({ cli, machine: { defaults: {} }, project: { ...project, vm: true } });
    expect(plan).not.toHaveProperty('vm');
    expect(plan.droppedVm).toBe(true);
  });

  it('leaves it off when nobody asks', () => {
    expect(resolvePlan({ cli, machine: { defaults: {} }, project })).not.toHaveProperty('vm');
  });
});
