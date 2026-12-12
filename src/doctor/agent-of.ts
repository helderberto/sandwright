import { agentNamed } from '#/agents';
import { AGENT } from '#/shared';
import type { DoctorDeps, MachineLoad } from './types.ts';

// The project's agent beats the machine's, as in a run, and agent beats the first of agents. A project config that won't load counts as none.
export const agentOf = async ({
  deps,
  repo,
  machine,
}: {
  deps: DoctorDeps;
  repo: string | null;
  machine: MachineLoad;
}) => {
  const project = repo === null ? null : await deps.loadProjectConfig(repo).catch(() => null);
  const defaults = { ...machine.config?.defaults, ...project?.defaults };
  return {
    agent: agentNamed(defaults.agent ?? defaults.agents?.[0] ?? AGENT.claudeCode),
    defaults,
  };
};
