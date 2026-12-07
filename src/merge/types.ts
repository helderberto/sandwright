// Where a branch stands against the repo's default branch, as fetched on the host.
export interface BaseState {
  readonly base: string;
  // Commits on the default branch that the branch lacks.
  readonly behind: number;
  readonly conflicts: readonly string[];
}
