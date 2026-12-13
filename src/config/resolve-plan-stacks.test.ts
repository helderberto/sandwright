import { DEFAULT_LABEL_NAMES } from '#/labels';
import { BUILT_IN_STACKS } from '#/stacks';
import type { Stack } from '#/shared';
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

const stack = (overrides: Partial<Stack>): Stack => ({
  name: 'x',
  markers: ['x'],
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: [],
  toolchainEnv: {},
  requires: [],
  installHint: '',
  ...overrides,
});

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
  labels: DEFAULT_LABEL_NAMES,
};

describe('resolvePlan stacks', () => {
  it('plans the built-in stacks when no config adds any', () => {
    expect(
      resolvePlan({ cli, machine: { defaults: {} }, project, size: { cpus: 8, memoryMb: 16_384 } })
        .stacks,
    ).toEqual(BUILT_IN_STACKS);
  });

  it('adds the machine stacks, then the project ones, which win by name', () => {
    const plan = resolvePlan({
      cli,
      machine: {
        defaults: {},
        settings: { stacks: [stack({ name: 'zig', checks: ['machine'] })] },
      },
      project: { ...project, settings: { stacks: [stack({ name: 'zig', checks: ['project'] })] } },
      size: { cpus: 8, memoryMb: 16_384 },
    });

    expect(plan.stacks?.filter(({ name }) => name === 'zig')).toEqual([
      stack({ name: 'zig', checks: ['project'] }),
    ]);
    expect(plan.stacks).toHaveLength(BUILT_IN_STACKS.length + 1);
  });

  it('keeps a project toolchain path the machine never listed out of the plan', () => {
    const plan = resolvePlan({
      cli,
      machine: { defaults: {} },
      project: {
        ...project,
        settings: { stacks: [stack({ name: 'zig', toolchainPaths: ['~/.zig'] })] },
      },
      size: { cpus: 8, memoryMb: 16_384 },
    });

    expect(plan.stacks?.find(({ name }) => name === 'zig')?.toolchainPaths).toEqual([]);
  });
});
