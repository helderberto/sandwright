import type { FlakyList } from '#/flaky';
import { repoName, sinceYesterday } from '#/run-view';
import { firstTry, triageRuns } from '#/shared';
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

const runTitle = (run: RunRecord): string =>
  run.issue === null ? run.name : `#${run.issue.number} ${run.issue.title}`;

const lastActivity = (run: RunRecord): number =>
  Date.parse(run.finishedAt ?? run.startedAt ?? run.queuedAt);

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
  const digest = sinceYesterday({
    runs,
    sightings: Object.values(flaky).flatMap((list) =>
      Object.entries(list).flatMap(([file, entry]) =>
        entry.sightings.map(({ runId }) => ({ file, runId })),
      ),
    ),
    now,
  });
  return {
    needsYou: needsYou({ all: runs, recent, pausedRepos }),
    ...digest,
    firstTry: firstTry(recent.filter((run) => run.revert === null)),
  };
};
