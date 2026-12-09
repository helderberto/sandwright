export type WatchArgs =
  { readonly action: 'watch' | 'list' } | { readonly action: 'add' | 'rm'; readonly repo: string };

// What a listed project's watch is doing now.
export type ProjectState = 'watching' | 'paused' | 'budget spent' | 'not watching';

export interface ProjectStatus {
  readonly repo: string;
  readonly state: ProjectState;
  readonly dailyBudgetMs: number | null;
  readonly parallel: number | null;
  // The factory-health issue that paused the project, when one did.
  readonly healthIssue?: number;
}
