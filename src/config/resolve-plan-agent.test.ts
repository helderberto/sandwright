import { DEFAULT_LABEL_NAMES } from '#/labels';
import { agentNamed } from '#/agents';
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

describe('resolvePlan, the agent', () => {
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

  it('is Claude Code unless told otherwise', () => {
    expect(resolvePlan({ cli, machine: { defaults: {} }, project })).toMatchObject({
      agent: 'claude-code',
      model: 'claude-opus-5-5',
    });
  });

  it("lets the CLI beat the project, the project beat the machine, and takes the agent's own model", () => {
    const codexModel = agentNamed('codex').defaultModel;

    expect(resolvePlan({ cli, machine: { defaults: { agent: 'codex' } }, project })).toMatchObject({
      agent: 'codex',
      model: codexModel,
    });
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { agent: 'claude-code' } },
        machine: { defaults: { agent: 'codex' } },
        project: { ...project, defaults: { agent: 'codex' } },
      }),
    ).toMatchObject({ agent: 'claude-code', model: 'claude-opus-5-5' });
  });

  it('skips the review for an agent but Claude Code, whose reviewer runs on Claude', () => {
    const plan = (overrides: object) =>
      resolvePlan({ cli: { ...cli, overrides }, machine: { defaults: {} }, project });

    expect(plan({ agent: 'codex' }).review).toBe(false);
    expect(plan({ agent: 'codex', review: true }).review).toBe(true);
    expect(plan({}).review).toBe(true);
  });

  it('keeps a model that was chosen', () => {
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { agent: 'codex', model: 'o9' } },
        machine: { defaults: {} },
        project,
      }),
    ).toMatchObject({ agent: 'codex', model: 'o9' });
  });
});
