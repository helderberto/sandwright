import { AGENT } from './constants.ts';

// A record from before agents were chosen ran Claude Code.
export const runAgent = (run: { readonly agent: string | null }) => run.agent ?? AGENT.claudeCode;

export const agentModel = (run: { readonly agent: string | null; readonly model: string }) =>
  `${runAgent(run)} · ${run.model}`;
