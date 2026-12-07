// An open pull request that fell behind the default branch: what it conflicts on or fails.
export interface StalePull {
  readonly pull: number;
  readonly base: string;
  readonly reason: string;
  // The issues it closes, so no issue run works on its branch at the same time.
  readonly issues: readonly number[];
}
