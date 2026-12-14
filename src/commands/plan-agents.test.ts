import { DEFAULT_SETTINGS, type RunPlan } from '#/shared';
import { planAgents } from './plan-agents.ts';

const plan = (overrides: Partial<RunPlan>) =>
  ({
    agent: 'claude-code',
    model: 'big',
    review: false,
    reviewModel: null,
    settings: DEFAULT_SETTINGS,
    ...overrides,
  }) as RunPlan;

const named = (agents: ReturnType<typeof planAgents>) =>
  agents.map(({ agent, model }) => `${agent.name}:${model}`);

describe('planAgents', () => {
  it("is the run's agent alone by default", () => {
    expect(named(planAgents(plan({})))).toEqual(['claude-code:big']);
  });

  it("adds the reviewer's agent when it differs", () => {
    expect(
      named(planAgents(plan({ review: true, reviewAgent: 'codex', reviewModel: 'r' }))),
    ).toEqual(['claude-code:big', 'codex:r']);
  });

  it('adds every agent a route or an escalation step may run', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      routes: [{ label: 'docs', agent: 'codex', model: 'c1' }],
      escalate: [{ model: 'mid' }],
    } as const;

    expect(named(planAgents(plan({ settings })))).toEqual([
      'claude-code:big',
      'claude-code:mid',
      'codex:c1',
      'codex:mid',
    ]);
  });
});
