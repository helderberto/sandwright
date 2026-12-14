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

const noCommands = { setup: [], beforeRun: [], afterRun: [] };

describe('resolvePlan, evidence', () => {
  it("plans the project's evidence command", () => {
    const evidence = { command: 'pnpm evidence', widths: [360], themes: ['light' as const] };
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
    };
    const plan = (withEvidence: boolean) =>
      resolvePlan({
        cli,
        machine: { defaults: {} },
        project: withEvidence ? { ...project, evidence } : project,
        size: { cpus: 8, memoryMb: 16_384 },
      });

    expect(plan(true).evidence).toEqual(evidence);
    expect(plan(false)).not.toHaveProperty('evidence');
  });
});
