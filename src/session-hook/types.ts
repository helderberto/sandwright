// A piece of the run's context, worked out on the host, such as the issue.
export interface Section {
  readonly title: string;
  readonly text: string;
}

// What sandwright hands the hook, on its command line.
export interface SessionConfig {
  // The handoff note's path in the worktree. Read and written live: the agent changes it.
  readonly note: string;
  // The commit the run's branch started from.
  readonly base: string;
  readonly sections: readonly Section[];
}

// The part of Claude Code's SessionStart and PreCompact input the hook reads.
export interface SessionInput {
  readonly hook_event_name?: string;
}
