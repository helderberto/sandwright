// What init reads from a repo: its file paths and the text of the few it parses.
export interface RepoFacts {
  readonly files: readonly string[];
  readonly contents: Readonly<Record<string, string>>;
}

export interface Proposal {
  readonly setup: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly checks: readonly string[];
}
