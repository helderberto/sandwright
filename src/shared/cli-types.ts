import type { RunDefaults } from './types.ts';

export interface CliArgs {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly overrides: Partial<RunDefaults>;
  readonly issues: readonly number[] | null;
  // False with --no-keep-awake, null when the flag isn't given.
  readonly keepAwake: false | null;
  // An existing branch to work on instead of a new one, for a single task.
  readonly branch: string | null;
  // Keep checking GitHub for ready issues until the budget runs out or the watch is stopped.
  readonly watch: boolean;
  // Null when the flag isn't given.
  readonly pollMs: number | null;
  readonly dailyBudgetMs: number | null;
  // With --triage, a triage pass labels issues before the ready ones are read.
  readonly triage: boolean;
  // Open pull requests to adopt, with --pr.
  readonly pulls: readonly number[] | null;
  // Adopt an open pull request from any branch, not only sandwright/ ones.
  readonly adoptAny: boolean;
  // Start issues on new branches, though an earlier run kept one with commits.
  readonly fresh: boolean;
  // Run issues named with --issues even when a blocker is still open.
  readonly ignoreBlockers: boolean;
  // Start the batch without first running its checks on the base branch.
  readonly skipPreflight: boolean;
}
