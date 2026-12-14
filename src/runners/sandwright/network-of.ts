import { agentNamed, type Agent } from '#/agents';
import type { Network, ObservedHost } from '#/sandbox';
import type { Job } from '#/shared';

const iokitOf = (job: Pick<Job, 'iokit'>) =>
  job.iokit === undefined || job.iokit.length === 0 ? {} : { iokit: job.iokit };

// Setup reaches any public host through the proxy, which still refuses loopback and private
// addresses. Each host it reaches is logged, as in observe mode.
export const SETUP_NETWORK: Network = { mode: 'observe', allow: [] };

const hostPortsOf = (job: Pick<Job, 'hostPorts'>) =>
  job.hostPorts === undefined || job.hostPorts.length === 0 ? {} : { hostPorts: job.hostPorts };

const machOf = (job: Pick<Job, 'mach'>) =>
  job.mach === undefined || (job.mach.register.length === 0 && job.mach.lookup.length === 0)
    ? {}
    : { mach: job.mach };

// Setup reaches the job's host ports and Mach names too.
export const setupNetworkOf = (job: Pick<Job, 'hostPorts' | 'mach' | 'iokit'>): Network => ({
  ...SETUP_NETWORK,
  ...hostPortsOf(job),
  ...machOf(job),
  ...iokitOf(job),
});

// What the agent's phase reaches: its own API and that of each escalation step, plus the hosts the config adds.
export const networkOf = ({
  job,
  agent,
}: {
  job: Pick<Job, 'network' | 'hostPorts' | 'mach' | 'iokit' | 'model' | 'escalate'>;
  agent: Pick<Agent, 'networkHosts'>;
}): Network => ({
  mode: job.network?.mode ?? 'enforce',
  allow: [
    ...new Set([
      ...agent.networkHosts(job.model),
      ...(job.escalate ?? []).flatMap((step) => agentNamed(step.agent).networkHosts(step.model)),
      ...(job.network?.allow ?? []),
    ]),
  ],
  ...hostPortsOf(job),
  ...machOf(job),
  ...iokitOf(job),
});

// The log line for host ports the project listed and the machine file doesn't allow.
export const droppedPortsLine = ({ droppedHostPorts }: Pick<Job, 'droppedHostPorts'>) =>
  droppedHostPorts === undefined || droppedHostPorts.length === 0
    ? null
    : `sandwright: host ports ${droppedHostPorts.join(', ')} in sandbox.hostPorts are not open. To allow them, add them to sandbox.hostPorts in ~/.config/sandwright/config.json.\n`;

// The log line for Mach names the project listed and the machine file doesn't allow.
export const droppedMachLine = ({ droppedMach }: Pick<Job, 'droppedMach'>) => {
  const names = [
    ...(droppedMach?.register ?? []).map((name) => `${name} (register)`),
    ...(droppedMach?.lookup ?? []).map((name) => `${name} (lookup)`),
  ];
  return names.length === 0
    ? null
    : `sandwright: Mach names ${names.join(', ')} in the project's sandbox.mach are not allowed. To allow them, add them to sandbox.mach in ~/.config/sandwright/config.json.\n`;
};

// The log line for IOKit classes the project listed and the machine file doesn't allow.
export const droppedIokitLine = ({ droppedIokit }: Pick<Job, 'droppedIokit'>) =>
  droppedIokit === undefined || droppedIokit.length === 0
    ? null
    : `sandwright: IOKit classes ${droppedIokit.join(', ')} in the project's sandbox.iokit are not allowed. To allow them, add them to sandbox.iokit in ~/.config/sandwright/config.json.\n`;

// The log lines for what a project's config asked of the network beyond the machine file's ceiling.
export const droppedNetworkLines = ({
  droppedNetworkHosts = [],
  droppedNetworkMode = false,
  droppedMach,
  droppedIokit,
}: Pick<Job, 'droppedNetworkHosts' | 'droppedNetworkMode' | 'droppedMach' | 'droppedIokit'>) => [
  ...[droppedMachLine({ droppedMach }), droppedIokitLine({ droppedIokit })].filter(
    (line) => line !== null,
  ),
  ...(droppedNetworkHosts.length === 0
    ? []
    : [
        `sandwright: hosts ${droppedNetworkHosts.join(', ')} in the project's network.allow are not allowed. To allow them, add them to network.allow in ~/.config/sandwright/config.json.\n`,
      ]),
  ...(droppedNetworkMode
    ? [
        "sandwright: the project's network.mode observe is ignored, so hosts off the list stay refused. Only ~/.config/sandwright/config.json sets network.mode.\n",
      ]
    : []),
];

// The log line for a project that asked for the VM mode on macOS when the machine file doesn't allow it.
export const droppedVmLine = ({
  job,
  platform,
}: {
  job: Pick<Job, 'droppedVm'>;
  platform: NodeJS.Platform;
}) =>
  job.droppedVm === true && platform === 'darwin'
    ? 'sandwright: this project asks for sandbox.vm, but ~/.config/sandwright/config.json does not allow it, so this run uses Seatbelt and tests that start local servers can fail. To allow it, set sandbox.vm to true there and set up the VM: see docs/sandbox-vm.md.\n'
    : null;

// The log line for a host the agent's phase reached or was refused. Reached hosts are logged in observe mode, which setup runs in.
export const hostLogLine = ({ event }: { event: ObservedHost }) => {
  if (event.blocked) {
    return `sandwright: blocked host ${event.host}. To allow it, add "${event.host}" to network.allow.\n`;
  }
  return event.mode === 'observe' ? `sandwright: reached host ${event.host}\n` : null;
};
