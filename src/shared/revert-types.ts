// A merge sandwright reverted because it turned main red.
export interface RunRevert {
  // The revert pull request, merged.
  readonly url: string;
  // The first check that failed on main, as one line. Untrusted text.
  readonly reason: string;
  readonly at: string;
}
