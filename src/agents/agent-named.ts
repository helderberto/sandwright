import { AGENT, type AgentName } from '#/shared';
import { claudeCode } from './claude-code/claude-code.ts';
import { codex } from './codex/codex.ts';
import { opencode } from './opencode/opencode.ts';
import type { Agent } from './types.ts';

const AGENT_ADAPTERS = {
  [AGENT.claudeCode]: claudeCode,
  [AGENT.codex]: codex,
  [AGENT.opencode]: opencode,
} as const satisfies Record<AgentName, Agent>;

export const agentNamed = (name: AgentName): Agent => AGENT_ADAPTERS[name];
