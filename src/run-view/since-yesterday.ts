import { totalCost } from '#/shared';

const WINDOW_MS = 24 * 3_600_000;

export interface MergedItem {
  readonly title: string;
  readonly url: string | null;
}

export interface RevertedItem {
  readonly title: string;
  // The revert pull request.
  readonly url: string;
  readonly reason: string;
}

// One run that saw a test file flake.
export interface FlakySighting {
  readonly file: string;
  readonly runId: string;
}

export interface SinceYesterday {
  readonly merged: readonly MergedItem[];
  readonly reverted: readonly RevertedItem[];
  readonly flaky: readonly string[];
  readonly costUsd: number | null;
}

// Both the stored record and the dashboard's copy of it: the digest reads only these fields.
interface DigestRun {
  readonly id: string;
  readonly name: string;
  readonly issue: { readonly number: number; readonly title: string } | null;
  readonly status: string;
  readonly batch: { readonly merge: boolean } | null;
  readonly prUrl: string | null;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly passes: readonly { readonly costUsd?: number }[];
  readonly revert?: { readonly url: string; readonly reason: string; readonly at: string } | null;
}

const runTitle = (run: DigestRun): string =>
  run.issue === null ? run.name : `#${run.issue.number} ${run.issue.title}`;

const lastActivity = (run: DigestRun): number =>
  Date.parse(run.finishedAt ?? run.startedAt ?? run.queuedAt);

// The last 24 hours, read from the runs alone: the same digest on the dashboard and in the push.
export const sinceYesterday = ({
  runs,
  sightings,
  now,
}: {
  runs: readonly DigestRun[];
  sightings: readonly FlakySighting[];
  now: number;
}): SinceYesterday => {
  const recent = runs.filter((run) => lastActivity(run) >= now - WINDOW_MS);
  const recentIds = new Set(recent.map((run) => run.id));
  return {
    merged: recent
      .filter(
        (run) =>
          run.status === 'done' && run.batch?.merge === true && (run.revert ?? null) === null,
      )
      .map((run) => ({ title: runTitle(run), url: run.prUrl })),
    reverted: runs.flatMap((run) =>
      run.revert != null && Date.parse(run.revert.at) >= now - WINDOW_MS
        ? [{ title: runTitle(run), url: run.revert.url, reason: run.revert.reason }]
        : [],
    ),
    flaky: [
      ...new Set(sightings.filter(({ runId }) => recentIds.has(runId)).map(({ file }) => file)),
    ],
    costUsd: totalCost(recent),
  };
};
