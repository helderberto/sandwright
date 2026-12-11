import { AGENT } from './constants.ts';

// A record from before agents were chosen ran Claude Code.
export const runAgent = (run: { readonly agent: string | null }) => run.agent ?? AGENT.claudeCode;

// An empty model is the agent's own default, so the agent alone names it.
export const agentModel = (run: { readonly agent: string | null; readonly model: string }) =>
  run.model === '' ? runAgent(run) : `${runAgent(run)} · ${run.model}`;
