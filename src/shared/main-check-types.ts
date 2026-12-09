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
