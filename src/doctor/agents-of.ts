import { agentNamed } from '#/agents';
import { choose, escalationOf } from '#/routes';
import { AGENT, type AgentModel } from '#/shared';
import { agentOf } from './agent-of.ts';
import type { DoctorDeps, MachineLoad } from './types.ts';

// Every agent and model a repo's runs may start: its own, each route's, each escalation step's, the reviewer's.
export const agentsOf = async ({
  deps,
  repo,
  machine,
}: {
  deps: DoctorDeps;
  repo: string | null;
  machine: MachineLoad;
}) => {
  const { model, defaults, settings } = await agentOf({ deps, repo, machine });
  const base: AgentModel = { agent: defaults.agent ?? AGENT.claudeCode, model };
  const starts = [base, ...settings.routes.map((route) => choose({ choice: route, from: base }))];
  const reviewer =
    defaults.review === false || defaults.reviewAgent === undefined
      ? []
      : [
          {
            agent: defaults.reviewAgent,
            model: defaults.reviewModel ?? agentNamed(defaults.reviewAgent).defaultModel,
          },
        ];
  return [
    ...starts.flatMap((start) => [
      start,
      ...escalationOf({ escalate: settings.escalate, from: start }),
    ]),
    ...reviewer,
  ]
    .filter(
      (one, i, all) => all.findIndex((x) => x.agent === one.agent && x.model === one.model) === i,
    )
    .map((one) => ({ agent: agentNamed(one.agent), model: one.model }));
};
