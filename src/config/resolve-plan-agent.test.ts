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
    expect(plan({ agent: 'opencode' }).review).toBe(false);
    expect(plan({ agent: 'opencode', review: true }).review).toBe(true);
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

  it('runs OpenCode on a DeepSeek model unless another is chosen', () => {
    const plan = (overrides: object) =>
      resolvePlan({ cli: { ...cli, overrides }, machine: { defaults: {} }, project });

    expect(plan({ agent: 'opencode' })).toMatchObject({
      agent: 'opencode',
      model: 'deepseek/deepseek-v4-pro',
    });
    expect(plan({ agent: 'opencode', model: 'moonshotai/kimi-k3' }).model).toBe(
      'moonshotai/kimi-k3',
    );
  });

  it('refuses a model OpenCode has no provider for, before the run starts, listing the providers', () => {
    expect(() =>
      resolvePlan({
        cli: { ...cli, overrides: { agent: 'opencode', model: 'openai/gpt-5' } },
        machine: { defaults: {} },
        project,
      }),
    ).toThrow(/openai\/gpt-5.*deepseek, alibaba/);
  });

  it('refuses a model of another agent that OpenCode inherits from the config', () => {
    expect(() =>
      resolvePlan({
        cli,
        machine: { defaults: { agent: 'opencode', model: 'claude-opus-5-5' } },
        project,
      }),
    ).toThrow(/must be provider\/model/);
  });

  it('refuses a reviewer model OpenCode has no provider for, only when the review runs', () => {
    const overrides = { reviewAgent: 'opencode', reviewModel: 'gpt-5' } as const;

    expect(() =>
      resolvePlan({ cli: { ...cli, overrides }, machine: { defaults: {} }, project }),
    ).toThrow(/--review-model|reviewModel/);
    expect(
      resolvePlan({
        cli: { ...cli, overrides: { ...overrides, review: false } },
        machine: { defaults: {} },
        project,
      }).review,
    ).toBe(false);
  });

  it('refuses a route or an escalation step whose model its agent cannot run', () => {
    const bad = (settings: Record<string, unknown>) => () =>
      resolvePlan({
        cli,
        machine: { defaults: {}, settings },
        project,
      });

    expect(bad({ routes: [{ label: 'docs', agent: 'opencode', model: 'openai/gpt-5' }] })).toThrow(
      /routes\[0\].*openai\/gpt-5/,
    );
    expect(bad({ escalate: [{ model: 'fine' }, { agent: 'opencode', model: 'gpt-5' }] })).toThrow(
      /escalate\[1\]/,
    );
  });
});
