export interface WorkCommit {
  readonly sha: string;
  readonly subject: string;
}

export interface RunWork {
  readonly baseBranch: string;
  readonly commits: readonly WorkCommit[];
  readonly files: number;
  readonly added: number;
  readonly removed: number;
}

export interface WorkPayload {
  readonly work: RunWork | null;
}
