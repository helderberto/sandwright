// What a run's record keeps of that check: text a person reads, secrets masked.
export interface RunMainCheck {
  readonly passed: boolean;
  // The first check that failed on main.
  readonly failed: string | null;
  // The revert pull request, or why it wasn't merged.
  readonly revert: string | null;
  readonly held: 'person' | 'red' | null;
}

// What checking main after a merge found.
export interface MainCheck {
  readonly passed: boolean;
  // The first check that failed on main.
  readonly failed?: { readonly command: string; readonly output: string };
  // The revert pull request, merged, or why it wasn't.
  readonly revert?: string | Error;
  // Why a failure wasn't reverted: a person merged it, or main was already red.
  readonly held?: 'person' | 'red';
}
