import { agentNamed } from '#/agents';
import type { AgentChoice, AgentModel, Route } from '#/shared';

// An agent without a model runs its default model, unless it is the agent already running.
export const choose = ({ choice, from }: { choice: AgentChoice; from: AgentModel }): AgentModel => {
  const agent = choice.agent ?? from.agent;
  const fallback = agent === from.agent ? from.model : agentNamed(agent).defaultModel;
  return { agent, model: choice.model ?? fallback };
};

const SIZE_LABEL = 'size:';

// The first route that an issue's label, or its size:<size> label, matches.
export const routeFor = ({
  routes,
  labels,
}: {
  routes: readonly Route[];
  labels: readonly string[];
}): Route | null =>
  routes.find(
    ({ label, size }) =>
      (label !== undefined && labels.includes(label)) ||
      (size !== undefined && labels.includes(`${SIZE_LABEL}${size}`)),
  ) ?? null;

// Each step builds on the one before it, so `{ model: 'x' }` after a Codex step stays on Codex.
export const escalationOf = ({
  escalate,
  from,
}: {
  escalate: readonly AgentChoice[];
  from: AgentModel;
}): readonly AgentModel[] =>
  escalate.reduce<readonly AgentModel[]>(
    (steps, choice) => [...steps, choose({ choice, from: steps.at(-1) ?? from })],
    [],
  );

// The agent and model of the pass that follows `failed` failed passes. The last step stays.
export const stepFor = ({
  run,
  failed,
}: {
  run: AgentModel & { readonly escalate?: readonly AgentModel[] };
  failed: number;
}): AgentModel => {
  const { escalate = [] } = run;
  return failed === 0 || escalate.length === 0
    ? { agent: run.agent, model: run.model }
    : (escalate[Math.min(failed, escalate.length) - 1] ?? run);
};
