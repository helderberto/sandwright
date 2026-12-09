import type { FirstTry } from '#/shared';

export interface ReportedMerge {
  readonly title: string;
  readonly url: string | null;
}

export interface ReportedRevert {
  readonly title: string;
  // The revert pull request.
  readonly url: string;
  readonly reason: string;
}

// A report as kept: when it went out, and what it said.
export interface StoredReport {
  readonly at: string;
  readonly report: Report;
}

// The sections of the morning report, in the order it shows them.
export interface Report {
  readonly needsYou: readonly string[];
  readonly merged: readonly ReportedMerge[];
  readonly reverted: readonly ReportedRevert[];
  readonly flaky: readonly string[];
  readonly costUsd: number | null;
  readonly firstTry: FirstTry;
}
