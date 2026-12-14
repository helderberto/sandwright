import type { Agent, AgentEvent, AgentSettings } from '#/agents';
import type { Job, TrackActivity } from '#/shared';

export interface ExecResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
}

interface IterationReport {
  readonly sessionId?: string;
  readonly usage?: {
    readonly inputTokens: number;
    readonly cacheCreationInputTokens: number;
    readonly cacheReadInputTokens: number;
    readonly outputTokens: number;
  };
  readonly contextWindow?: { readonly tokens: number };
}

// What an agent pass reports back, whichever sandbox ran it.
export interface AgentRun {
  readonly iterations: readonly IterationReport[];
  readonly commits: readonly unknown[];
  readonly completionSignal?: string;
  readonly stdout: string;
}

export interface PassRequest {
  readonly agent: Agent;
  // The model the pass runs on. Absent: the job's.
  readonly model?: string;
  readonly settings: AgentSettings;
  readonly prompt: string;
  readonly maxIterations: number;
  // The agent says one of these when it is done. Absent means it has none.
  readonly completionSignal?: readonly string[];
  readonly signal: AbortSignal;
  readonly trackActivity: TrackActivity;
  // Gets each event the agent's stream yields.
  readonly read?: (event: AgentEvent) => void;
}

// A jail for one job's worktree: its branch, env, copied files and setup are in place.
export interface SandboxSession {
  // The hosts the agent's phase was refused so far. Absent when the sandbox has no allowlist.
  readonly network?: () => { readonly blocked: readonly string[] };
  readonly exec: (
    command: string,
    options?: { stdin?: string; onLine?: (line: string) => void },
  ) => Promise<ExecResult>;
  readonly run: (request: PassRequest) => Promise<AgentRun>;
  readonly close: () => Promise<void>;
}

export interface SandboxSpec {
  readonly job: Job;
  readonly secrets: Readonly<Record<string, string>>;
}

export interface AskRequest extends SandboxSpec {
  readonly agent: Agent;
  readonly settings: AgentSettings;
  readonly prompt: string;
  readonly signal: AbortSignal;
}

export interface Sandbox {
  readonly create: (spec: SandboxSpec) => Promise<SandboxSession>;
  // One agent pass in a jail that is gone afterwards. Resolves to what the agent printed.
  readonly ask: (request: AskRequest) => Promise<string>;
}
