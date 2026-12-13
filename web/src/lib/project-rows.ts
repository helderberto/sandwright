import {
  errorExcerpt,
  needsAttention,
  outcomeStrip,
  repoName,
  runTitle,
  type RunOutcome,
} from '#/run-view';

import { usedToday } from './limits';
import type { MachineProject, WatchState } from './machine-types';
import type { IssueQueue, MachineWatch, RunRecord, RunStatus } from './types';

export interface LastFailure {
  readonly runId: string;
  readonly title: string;
  readonly reason: string;
  readonly at: string;
}

export interface ProjectRow {
  readonly id: string;
  readonly repo: string;
  readonly name: string;
  readonly state: WatchState;
  readonly healthIssue?: number;
  readonly lastPoll: string | null;
  readonly strip: readonly RunOutcome[];
  readonly budget: { readonly usedMs: number; readonly capMs: number } | null;
  readonly openPrs: number;
  readonly attention: number;
  readonly lastFailure: LastFailure | null;
}

export interface ProjectData {
  readonly runs: readonly RunRecord[];
  readonly watches: readonly MachineWatch[];
  readonly queues: readonly IssueQueue[];
  readonly now: number;
}

const FAILURES: readonly RunStatus[] = ['failed', 'interrupted', 'incomplete', 'blocked'];

// Lower comes first: what needs a person, then what stopped by itself.
const STATE_RANK: Readonly<Record<WatchState, number>> = {
  'budget spent': 1,
  paused: 2,
  watching: 3,
  'not watching': 3,
};

const isMerged = (run: RunRecord): boolean => run.status === 'done' && run.batch?.merge === true;

const openPrs = (runs: readonly RunRecord[]): number =>
  new Set(
    runs
      .filter((run) => run.prUrl !== null && run.resolvedAt === null && !isMerged(run))
      .map((run) => run.prUrl),
  ).size;

const lastFailure = (runs: readonly RunRecord[]): LastFailure | null => {
  const [run] = runs
    .filter((candidate) => FAILURES.includes(candidate.status))
    .toSorted((a, b) => (b.finishedAt ?? b.queuedAt).localeCompare(a.finishedAt ?? a.queuedAt));
  if (run === undefined) {
    return null;
  }
  return {
    runId: run.id,
    title: runTitle(run),
    reason: run.error === null ? run.status : errorExcerpt(run.error),
    at: run.finishedAt ?? run.queuedAt,
  };
};

const budgetOf = ({
  project,
  runs,
  data,
}: {
  project: MachineProject;
  runs: readonly RunRecord[];
  data: ProjectData;
}): ProjectRow['budget'] => {
  if (project.dailyBudgetMs === null) {
    return null;
  }
  const watch = data.watches.find((candidate) => candidate.repo === project.repo);
  const watchRuns = runs.filter((run) => run.batchId === watch?.batchId);
  return { usedMs: usedToday({ runs: watchRuns, now: data.now }), capMs: project.dailyBudgetMs };
};

const rowOf = ({ project, data }: { project: MachineProject; data: ProjectData }): ProjectRow => {
  const runs = data.runs.filter((run) => run.repo === project.repo);
  return {
    id: project.id,
    repo: project.repo,
    name: repoName(project.repo),
    state: project.state,
    ...(project.healthIssue === undefined ? {} : { healthIssue: project.healthIssue }),
    lastPoll: data.queues.find((queue) => queue.repo === project.repo)?.checkedAt ?? null,
    strip: outcomeStrip(runs),
    budget: budgetOf({ project, runs, data }),
    openPrs: openPrs(runs),
    attention: runs.filter(needsAttention).length,
    lastFailure: lastFailure(runs),
  };
};

const rankOf = (row: ProjectRow): number => (row.attention > 0 ? 0 : STATE_RANK[row.state]);

// Every configured project, the ones needing a person first.
export const projectRows = ({
  projects,
  data,
}: {
  readonly projects: readonly MachineProject[];
  readonly data: ProjectData;
}): readonly ProjectRow[] =>
  projects
    .map((project) => rowOf({ project, data }))
    .toSorted(
      (a, b) => rankOf(a) - rankOf(b) || b.attention - a.attention || a.name.localeCompare(b.name),
    );
