import { agentNamed, type Agent } from '#/agents';
import { hostSize } from '#/sandbox';
import {
  AGENT,
  type AgentModel,
  type CliArgs,
  type Settings,
  type MachineSize,
  type RunPlan,
  type Stack,
} from '#/shared';
import { BUILT_IN_STACKS, mergeStacks } from '#/stacks';
import { capLimits } from './cap-limits.ts';
import { BUILT_IN_DEFAULTS } from './constants.ts';
import { resolveCheckLimits, workerEnv } from './resolve-check-limits.ts';
import { resolveIokit } from './resolve-iokit.ts';
import { resolveMach } from './resolve-mach.ts';
import { splitHostPorts } from './split-host-ports.ts';
import { resolveNetwork } from './resolve-network.ts';
import { resolveVm } from './resolve-vm.ts';
import { choose, escalationOf } from '#/routes';
import { resolveSettings } from './resolve-settings.ts';
import type { SettingsLayer } from './settings-types.ts';
import type { LoadedConfig } from './types.ts';

// Every value in a settings layer was checked by the stacks schema entry's parse.
const userStacks = (layer: SettingsLayer | undefined) => (layer?.stacks ?? []) as readonly Stack[];

// A model its agent can't run is refused here, before a run, a sandbox or a login is touched.
const refuseModel = ({ agent, model, label }: { agent: Agent; model: string; label: string }) => {
  const refusal = agent.modelRefusal(model);
  if (refusal !== null) {
    throw new Error(`${label}: ${refusal}`);
  }
};

// Every route and escalation step must name a model its agent runs.
const refuseChoices = ({
  settings,
  from,
}: {
  settings: Pick<Settings, 'routes' | 'escalate'>;
  from: AgentModel;
}) => {
  settings.routes.forEach((route, i) => {
    const chosen = choose({ choice: route, from });
    refuseModel({ agent: agentNamed(chosen.agent), model: chosen.model, label: `routes[${i}]` });
  });
  escalationOf({ escalate: settings.escalate, from }).forEach((step, i) => {
    refuseModel({ agent: agentNamed(step.agent), model: step.model, label: `escalate[${i}]` });
  });
};

export const resolvePlan = ({
  cli,
  machine,
  project,
  size = hostSize(),
}: { cli: CliArgs; size?: MachineSize } & LoadedConfig): RunPlan => {
  const chosen = { ...machine.defaults, ...project.defaults, ...cli.overrides };
  const agent = chosen.agent ?? BUILT_IN_DEFAULTS.agent;
  const reviewAgent = chosen.reviewAgent ?? agent;
  const model = chosen.model ?? agentNamed(agent).defaultModel;
  const review = chosen.review ?? (chosen.reviewAgent !== undefined || agent === AGENT.claudeCode);
  const reviewModel =
    chosen.reviewModel ?? (reviewAgent === agent ? null : agentNamed(reviewAgent).defaultModel);
  refuseModel({ agent: agentNamed(agent), model, label: 'model' });
  if (review) {
    refuseModel({
      agent: agentNamed(reviewAgent),
      model: reviewModel ?? model,
      label: 'reviewModel',
    });
  }
  const { open, dropped } = splitHostPorts({
    project: project.hostPorts,
    machine: machine.hostPorts,
  });
  const { dropped: droppedMach } = resolveMach({
    machine: machine.settings,
    project: project.settings,
  });
  const { dropped: droppedIokit } = resolveIokit({
    machine: machine.settings,
    project: project.settings,
  });
  const network = resolveNetwork({ machine: machine.settings, project: project.settings });
  const vm = resolveVm({ project: project.vm, machine: machine.vm });
  const settings = resolveSettings({ machine: machine.settings, project: project.settings });
  refuseChoices({ settings, from: { agent, model } });
  return {
    ...BUILT_IN_DEFAULTS,
    ...chosen,
    ...capLimits({ machine: machine.defaults, project: project.defaults }).limits,
    agent,
    model,
    reviewAgent,
    // Another agent's model name means nothing to the reviewer: it gets its own default.
    reviewModel,
    // Reviewing on Claude, which a Codex run has no login for, stays off unless a reviewer is set.
    review,
    stacks: mergeStacks({
      builtIn: BUILT_IN_STACKS,
      machine: userStacks(machine.settings),
      project: userStacks(project.settings),
    }).stacks,
    briefs: cli.briefs,
    repo: cli.repo,
    setup: project.setup,
    beforeRun: project.beforeRun,
    afterRun: project.afterRun,
    checks: project.checks ?? [],
    copyToWorktree: project.copyToWorktree,
    env: {
      ...workerEnv(resolveCheckLimits({ machine, size, hostCpus: hostSize().cpus }).checkWorkers),
      ...project.env,
    },
    labels: project.labels,
    settings,
    ...(open.length === 0 ? {} : { hostPorts: open }),
    ...(dropped.length === 0 ? {} : { droppedHostPorts: dropped }),
    ...(droppedMach.register.length === 0 && droppedMach.lookup.length === 0
      ? {}
      : { droppedMach }),
    ...(droppedIokit.length === 0 ? {} : { droppedIokit }),
    ...(network.droppedHosts.length === 0 ? {} : { droppedNetworkHosts: network.droppedHosts }),
    ...(network.droppedMode ? { droppedNetworkMode: true } : {}),
    ...(vm.on ? { vm: true } : {}),
    ...(vm.dropped ? { droppedVm: true } : {}),
    ...(project.evidence === undefined ? {} : { evidence: project.evidence }),
    failFirst:
      project.failFirst && project.testCommand !== null
        ? { testFiles: project.testFiles, testCommand: project.testCommand }
        : null,
  };
};
