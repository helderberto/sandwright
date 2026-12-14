import { agentNamed } from '#/agents';
import { resolveSettings } from '#/config';
import { AGENT } from '#/shared';
import type { DoctorDeps, MachineLoad } from './types.ts';

// The project's agent beats the machine's, as in a run. A project config that won't load counts as none.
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
  const agent = agentNamed(defaults.agent ?? AGENT.claudeCode);
  const settings = resolveSettings({
    machine: machine.config?.settings,
    project: project?.settings,
  });
  return { agent, model: defaults.model ?? agent.defaultModel, defaults, settings };
};
