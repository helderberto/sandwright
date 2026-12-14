import type { AgentName, PASS_END } from './constants.ts';
import type { PassReason } from './runner-types.ts';
import type { RunHandoff } from './handoff-types.ts';

// A token count, or a share of the model's context window.
export type ContextLimit = { readonly tokens: number } | { readonly percent: number };

export type PassEndReason = (typeof PASS_END)[keyof typeof PASS_END];

// How a pass ended. contextSize is the agent's last context in tokens, null when it reports none.
export interface PassEnd {
  readonly ended: PassEndReason;
  readonly contextSize: number | null;
  // What the pass cost in US dollars at list price. Absent when the agent reports none.
  readonly costUsd?: number;
  // What the pass hands on. Absent when the runner read none.
  readonly handoff?: RunHandoff;
  // The agent's session in the pass's last iteration. Absent when the agent reports none.
  readonly sessionId?: string;
}

export interface RunPass {
  // 1-based, in the order the run started them.
  readonly number: number;
  readonly reason: PassReason;
  readonly prompt: string;
  // The agent and model the pass ran on. Absent in records written before.
  readonly agent?: AgentName;
  readonly model?: string;
  readonly startedAt: string;
  readonly endedAt: string | null;
  // Why it ended, and the agent's last context size in tokens. Null while it runs, when it was
  // stopped, when the agent reports no usage, and in records written before.
  readonly ended: PassEndReason | null;
  readonly contextSize: number | null;
  // In US dollars at list price, from Claude Code's total_cost_usd. Absent when unknown.
  readonly costUsd?: number;
}
