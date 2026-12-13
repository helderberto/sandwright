// Where a branch stands against the repo's default branch, as fetched on the host.
export interface BaseState {
  readonly base: string;
  // Commits on the default branch that the branch lacks.
  readonly behind: number;
  readonly conflicts: readonly string[];
}

// Merging the default branch into a run's branch conflicted in these files.
export interface Conflict {
  readonly conflicts: readonly string[];
}

export interface FailedCommand {
  readonly command: string;
  readonly exitCode: number;
  readonly output: string;
}

// What broke once the default branch moved: a conflict, or a command that failed after the merge.
export type MainMoved = Conflict | FailedCommand;

// A sandbox on the run's branch: commands, and one agent pass to fix what merging broke.
export interface UpdateSession {
  readonly exec: (command: string) => Promise<{ exitCode: number; output: string }>;
  readonly fix: (failure: MainMoved) => Promise<void>;
}

// What a branch changed that the agent must not. For `script`, file is the script's name.
export interface GuardedChange {
  readonly kind: 'ci' | 'changelog' | 'checks' | 'suppressions' | 'script';
  readonly file: string;
}
