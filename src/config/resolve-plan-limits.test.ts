import { DEFAULT_LABEL_NAMES } from '#/labels';
import { resolvePlan } from './resolve-plan.ts';

const cli = {
  briefs: [],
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

const project = (defaults: { cpuQuota?: number; memoryMb?: number }) => ({
  setup: [],
  beforeRun: [],
  afterRun: [],
  checks: [],
  copyToWorktree: [],
  env: {},
  defaults,
  triage: { trustedAuthors: [] },
  failFirst: true,
  testFiles: [],
  testCommand: null,
  notes: 'issue-and-pr' as const,
  labels: DEFAULT_LABEL_NAMES,
});

describe('resolvePlan limits', () => {
  it('lets a project lower the machine limits', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: { cpuQuota: 400, memoryMb: 4096 } },
      project: project({ cpuQuota: 100, memoryMb: 512 }),
    });
    expect([plan.cpuQuota, plan.memoryMb]).toEqual([100, 512]);
  });

  it('never lets a project raise the machine limits', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: { cpuQuota: 100, memoryMb: 512 } },
      project: project({ cpuQuota: 400, memoryMb: 4096 }),
    });
    expect([plan.cpuQuota, plan.memoryMb]).toEqual([100, 512]);
  });

  it('takes the project limits when the machine sets none', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: project({ cpuQuota: 400, memoryMb: 4096 }),
    });
    expect([plan.cpuQuota, plan.memoryMb]).toEqual([400, 4096]);
  });
});
