// A pull request that merged into main: what a running run is told, not the diff.
export interface MainChange {
  readonly pr: string;
  readonly title: string;
  readonly files: readonly string[];
}
