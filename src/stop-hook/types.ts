// What sandwright hands the hook, on its command line.
export interface HookConfig {
  readonly checks: readonly string[];
  // The commit the run's branch started from: files changed since then are the agent's.
  readonly base: string;
}

// The part of Claude Code's Stop hook input the hook reads.
export interface HookInput {
  readonly stop_hook_active?: boolean;
}

export interface CheckResult {
  readonly exitCode: number;
  readonly output: string;
}

export interface HookResult {
  readonly exitCode: number;
  readonly stderr: string;
}
