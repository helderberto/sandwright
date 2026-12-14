import { agentNamed, type Agent } from '#/agents';
import { choose, escalationOf } from '#/routes';
import type { AgentModel, RunPlan } from '#/shared';

// Every agent and model a plan may run: the run's own, each route's, each escalation step's, the reviewer's.
export const planAgents = (plan: RunPlan): readonly { agent: Agent; model: string }[] => {
  const base: AgentModel = { agent: plan.agent, model: plan.model };
  const { routes, escalate } = plan.settings;
  const starts = [base, ...routes.map((route) => choose({ choice: route, from: base }))];
  const reviewer = plan.review
    ? [
        {
          agent: plan.reviewAgent ?? plan.agent,
          model: plan.reviewModel ?? plan.model,
        },
      ]
    : [];
  return [
    ...starts.flatMap((start) => [start, ...escalationOf({ escalate, from: start })]),
    ...reviewer,
  ]
    .filter(
      (one, i, all) => all.findIndex((x) => x.agent === one.agent && x.model === one.model) === i,
    )
    .map(({ agent, model }) => ({ agent: agentNamed(agent), model }));
};
