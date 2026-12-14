import { AGENT } from '#/shared';
import { agentNamed } from '#/agents';
import { choose, escalationOf, routeFor, stepFor } from './index.ts';

const base = { agent: AGENT.claudeCode, model: 'big' } as const;

describe('choose', () => {
  it('keeps the base for an empty choice', () => {
    expect(choose({ choice: {}, from: base })).toEqual(base);
  });

  it('swaps the model and keeps the agent', () => {
    expect(choose({ choice: { model: 'small' }, from: base })).toEqual({
      agent: AGENT.claudeCode,
      model: 'small',
    });
  });

  it("takes another agent's default model when only the agent changes", () => {
    expect(choose({ choice: { agent: AGENT.codex }, from: base })).toEqual({
      agent: AGENT.codex,
      model: agentNamed(AGENT.codex).defaultModel,
    });
  });

  it('keeps the model when the same agent is named again', () => {
    expect(choose({ choice: { agent: AGENT.claudeCode }, from: base })).toEqual(base);
  });
});

describe('routeFor', () => {
  const routes = [
    { label: 'docs', model: 'small' },
    { size: 'large', model: 'huge' },
  ];

  it('is null when no route matches', () => {
    expect(routeFor({ routes, labels: ['bug'] })).toBeNull();
  });

  it('matches an issue label', () => {
    expect(routeFor({ routes, labels: ['bug', 'docs'] })).toEqual(routes[0]);
  });

  it('matches a size as the size:<size> label', () => {
    expect(routeFor({ routes, labels: ['size:large'] })).toEqual(routes[1]);
    expect(routeFor({ routes, labels: ['large'] })).toBeNull();
  });

  it('takes the first route that matches', () => {
    expect(routeFor({ routes, labels: ['size:large', 'docs'] })).toEqual(routes[0]);
  });
});

describe('escalationOf', () => {
  it('resolves each step from the one before it', () => {
    expect(
      escalationOf({
        escalate: [{ model: 'mid' }, { agent: AGENT.codex }, { model: 'x' }],
        from: base,
      }),
    ).toEqual([
      { agent: AGENT.claudeCode, model: 'mid' },
      { agent: AGENT.codex, model: agentNamed(AGENT.codex).defaultModel },
      { agent: AGENT.codex, model: 'x' },
    ]);
  });
});

describe('stepFor', () => {
  const run = { ...base, escalate: [{ agent: AGENT.claudeCode, model: 'mid' }] };

  it('starts on the run agent and model', () => {
    expect(stepFor({ run, failed: 0 })).toEqual(base);
  });

  it('takes the next step after each failed pass, and stays on the last', () => {
    expect(stepFor({ run, failed: 1 })).toEqual(run.escalate[0]);
    expect(stepFor({ run, failed: 5 })).toEqual(run.escalate[0]);
  });

  it('never escalates without steps', () => {
    expect(stepFor({ run: base, failed: 3 })).toEqual(base);
  });
});
