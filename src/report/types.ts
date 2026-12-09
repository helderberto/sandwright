import type { FirstTry } from '#/shared';

export interface ReportedMerge {
  readonly title: string;
  readonly url: string | null;
}

// The sections of the morning report, in the order it shows them.
export interface Report {
  readonly needsYou: readonly string[];
  readonly merged: readonly ReportedMerge[];
  readonly flaky: readonly string[];
  readonly costUsd: number | null;
  readonly firstTry: FirstTry;
}
