import type { FlakyList } from '#/flaky';
import { repoName } from '#/run-view';
import { firstTry, totalCost, triageRuns } from '#/shared';
import type { RunRecord } from '#/shared';

import { REPORT_WINDOW_MS } from './constants.ts';
import type { Report } from './types.ts';

interface ReportInput {
  readonly runs: readonly RunRecord[];
  // Each project's flaky list, by repo.
  readonly flaky: Readonly<Record<string, FlakyList>>;
  readonly pausedRepos: readonly string[];
  readonly now: number;
}

const lastActivity = (run: RunRecord): number =>
  Date.parse(run.finishedAt ?? run.startedAt ?? run.queuedAt);

const runTitle = (run: RunRecord): string =>
  run.issue === null ? run.name : `#${run.issue.number} ${run.issue.title}`;

const attention = (runs: readonly RunRecord[]): readonly RunRecord[] => {
  const triage = triageRuns({ runs });
  return runs.filter((run) => triage.get(run.id)?.attention === true);
};

// What needs a person comes first: runs that ended short, follow-ups to check, paused projects.
const needsYou = ({
  all,
  recent,
  pausedRepos,
}: {
  all: readonly RunRecord[];
  recent: readonly RunRecord[];
  pausedRepos: readonly string[];
}): readonly string[] => [
  ...attention(all).map((run) => `${runTitle(run)}: ${run.status}`),
  ...recent
    .filter((run) => run.needsYou.length > 0)
    .map((run) => `${runTitle(run)}: ${run.needsYou.length} to check by hand`),
  ...pausedRepos.map((repo) => `${repoName(repo)}: paused`),
];

export const buildReport = ({ runs, flaky, pausedRepos, now }: ReportInput): Report => {
  const recent = runs.filter((run) => lastActivity(run) >= now - REPORT_WINDOW_MS);
  const recentIds = new Set(recent.map((run) => run.id));
  const revertedRuns = runs.filter(
    (run) => run.revert !== null && Date.parse(run.revert.at) >= now - REPORT_WINDOW_MS,
  );
  const mergedRuns = recent.filter(
    (run) => run.status === 'done' && run.batch?.merge === true && run.revert === null,
  );
  return {
    needsYou: needsYou({ all: runs, recent, pausedRepos }),
    merged: mergedRuns.map((run) => ({ title: runTitle(run), url: run.prUrl })),
    reverted: revertedRuns.flatMap((run) =>
      run.revert === null
        ? []
        : [{ title: runTitle(run), url: run.revert.url, reason: run.revert.reason }],
    ),
    flaky: Object.values(flaky).flatMap((list) =>
      Object.entries(list)
        .filter(([, entry]) => entry.sightings.some(({ runId }) => recentIds.has(runId)))
        .map(([file]) => file),
    ),
    costUsd: totalCost(recent),
    firstTry: firstTry(recent.filter((run) => run.revert === null)),
  };
};
