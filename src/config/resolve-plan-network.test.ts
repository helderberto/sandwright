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

describe('resolvePlan, network ceiling', () => {
  const machine = { defaults: {}, settings: { 'network.allow': ['registry.npmjs.org'] } };

  it('narrows to the machine list, and names what it dropped', () => {
    const plan = resolvePlan({
      cli,
      machine,
      project: {
        ...project,
        settings: {
          'network.allow': ['registry.npmjs.org', 'evil.com'],
          'network.mode': 'observe',
        },
      },
    });

    expect(plan.settings.network).toEqual({ allow: ['registry.npmjs.org'], mode: 'enforce' });
    expect(plan.droppedNetworkHosts).toEqual(['evil.com']);
    expect(plan.droppedNetworkMode).toBe(true);
  });

  it('says nothing when the project widens nothing', () => {
    const plan = resolvePlan({ cli, machine, project });

    expect(plan).not.toHaveProperty('droppedNetworkHosts');
    expect(plan).not.toHaveProperty('droppedNetworkMode');
  });
});
