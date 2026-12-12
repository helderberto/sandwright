import type { AgentName } from '#/shared';

// The first agent after the current one in the chain that has a login. Null at the chain's end.
export const nextAgent = ({
  chain,
  current,
  hasLogin,
}: {
  chain: readonly AgentName[];
  current: AgentName;
  hasLogin: (agent: AgentName) => boolean;
}): AgentName | null =>
  chain.slice(chain.indexOf(current) + 1).find((agent) => hasLogin(agent)) ?? null;
