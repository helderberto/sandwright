// One file a run changed against its base. A binary file counts no lines.
export interface DiffFile {
  // Agent-written: show it as text.
  readonly path: string;
  readonly added: number;
  readonly removed: number;
}

// What a run changed against its base, read on the host as a pass ends.
export interface RunDiff {
  readonly files: readonly DiffFile[];
  readonly added: number;
  readonly removed: number;
  // GitHub's compare view for the branch. Null when it isn't pushed, or the remote isn't GitHub.
  readonly compareUrl: string | null;
}
