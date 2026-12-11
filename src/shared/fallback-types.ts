import type { AgentName } from './constants.ts';

// The agents a run hands over to, in order, when its agent can't go on.
export interface Fallback {
  // The whole chain, the run's own agent first.
  readonly agents: readonly AgentName[];
  // A plan limit that resets further away than this hands over instead of pausing.
  readonly afterMs: number;
  // An agent that says it's blocked hands over too.
  readonly onBlocked: boolean;
}

// One handover in a run's fallback chain. reason is sandwright's text, not an agent's.
export interface AgentSwitch {
  readonly from: AgentName;
  readonly to: AgentName;
  readonly reason: string;
  readonly at: string;
  // The passes the run had made before the switch: the next agent's start at afterPass + 1.
  readonly afterPass: number;
}

// The config keys the chain comes from. Each absent when unset.
export interface FallbackDefaults {
  readonly agents?: readonly AgentName[];
  readonly fallbackAfterMs?: number;
  readonly fallbackOnBlocked?: boolean;
}

// A handover as the run makes it. The record adds when, and the pass count.
export interface Handover {
  readonly from: AgentName;
  readonly to: AgentName;
  readonly reason: string;
  // The next agent's model.
  readonly model: string;
}
