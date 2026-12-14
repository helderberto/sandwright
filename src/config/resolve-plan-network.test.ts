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

  it('opens only the Mach names the machine allows, and names the rest', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {}, settings: { 'sandbox.mach.register': ['org.chromium.*'] } },
      project: {
        ...project,
        settings: { 'sandbox.mach.register': ['org.chromium.A', 'com.evil.B'] },
      },
    });

    expect(plan.settings.sandbox.mach).toEqual({ register: ['org.chromium.A'], lookup: [] });
    expect(plan.droppedMach).toEqual({ register: ['com.evil.B'], lookup: [] });
  });

  it('opens only the IOKit names the machine allows, and names the rest', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {}, settings: { 'sandbox.iokit': ['RootDomainUserClient'] } },
      project: {
        ...project,
        settings: { 'sandbox.iokit': ['RootDomainUserClient', 'EvilUserClient'] },
      },
    });

    expect(plan.settings.sandbox.iokit).toEqual(['RootDomainUserClient']);
    expect(plan.droppedIokit).toEqual(['EvilUserClient']);
  });

  it('says nothing when the project widens nothing', () => {
    const plan = resolvePlan({ cli, machine, project });

    expect(plan).not.toHaveProperty('droppedNetworkHosts');
    expect(plan).not.toHaveProperty('droppedNetworkMode');
    expect(plan).not.toHaveProperty('droppedMach');
    expect(plan).not.toHaveProperty('droppedIokit');
  });
});
