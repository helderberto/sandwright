import type { Agent } from '#/agents';
import type { HostEvent, Network } from '#/sandbox';
import type { Job } from '#/shared';

// What the agent's phase reaches: its own API, plus the hosts the config adds. Setup is open instead.
export const networkOf = ({
  job,
  agent,
}: {
  job: Job;
  agent: Pick<Agent, 'networkHosts'>;
}): Network => ({
  mode: job.network?.mode ?? 'enforce',
  allow: [...new Set([...agent.networkHosts, ...(job.network?.allow ?? [])])],
});

// The log line for a host the agent's phase reached or was refused. Reached hosts are logged in observe mode only.
export const hostLogLine = ({ event, mode }: { event: HostEvent; mode: Network['mode'] }) => {
  if (event.blocked) {
    return `sandwright: blocked host ${event.host}. To allow it, add "${event.host}" to network.allow.\n`;
  }
  return mode === 'observe' ? `sandwright: reached host ${event.host}\n` : null;
};
