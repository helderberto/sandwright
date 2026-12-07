import { isActive, summarize } from './runs';
import type { RunRecord } from './types';

export interface Project {
  readonly repo: string;
  readonly label: string;
}

const segments = (path: string): readonly string[] =>
  path.split(/[\\/]/).filter((part) => part !== '');

const tail = (repo: string, depth: number): string => segments(repo).slice(-depth).join('/');

const isDistinct = (labels: readonly string[]): boolean => new Set(labels).size === labels.length;

// Same-named repos all take the shortest path ending that tells each one apart.
const labelGroup = (repos: readonly string[]): readonly Project[] => {
  const longest = Math.max(...repos.map((repo) => segments(repo).length));
  const depth =
    Array.from({ length: longest }, (_, index) => index + 1).find((candidate) =>
      isDistinct(repos.map((repo) => tail(repo, candidate))),
    ) ?? longest;
  return repos.map((repo) => ({ repo, label: tail(repo, depth) || repo }));
};

export const listProjects = (runs: readonly RunRecord[]): readonly Project[] =>
  [...Map.groupBy(new Set(runs.map((run) => run.repo)), (repo) => tail(repo, 1)).values()]
    .flatMap(labelGroup)
    .toSorted(
      (a, b) =>
        a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }) ||
        a.repo.localeCompare(b.repo),
    );

export interface BatchProgress {
  readonly finished: number;
  readonly size: number;
}

export interface ProjectActivity extends Project {
  readonly running: number;
  readonly queued: number;
  readonly attention: number;
  readonly batch: BatchProgress | null;
  readonly lastActive: string;
}

const RECENT_MS = 7 * 24 * 60 * 60 * 1000;

const lastTouched = (run: RunRecord): string =>
  [run.queuedAt, run.startedAt ?? '', run.finishedAt ?? ''].toSorted().at(-1) ?? run.queuedAt;

const latest = (runs: readonly RunRecord[]): string =>
  runs.map(lastTouched).toSorted().at(-1) ?? '';

// The batch queued last, while any of its runs is still active.
const currentBatch = (runs: readonly RunRecord[]): BatchProgress | null => {
  const newest = runs.toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt))[0];
  const members = runs.filter((run) => run.batchId === newest?.batchId);
  const finished = members.filter((run) => !isActive(run.status)).length;
  return finished === members.length ? null : { finished, size: members.length };
};

const activityOf = ({
  project,
  runs,
  now,
}: {
  readonly project: Project;
  readonly runs: readonly RunRecord[];
  readonly now: number;
}): ProjectActivity => {
  const summary = summarize(runs);
  return {
    ...project,
    running: summary.running,
    queued: summary.queued,
    attention: summary.attention,
    batch: currentBatch(runs),
    lastActive: summary.running > 0 ? new Date(now).toISOString() : latest(runs),
  };
};

// Repos with runs in the last seven days, with what each is doing.
export const projectsFrom = (
  runs: readonly RunRecord[],
  now: number,
): readonly ProjectActivity[] => {
  const recent = runs.filter(
    (run) => isActive(run.status) || now - Date.parse(lastTouched(run)) <= RECENT_MS,
  );
  return listProjects(recent).map((project) =>
    activityOf({ project, runs: filterByProject(recent, project.repo), now }),
  );
};

export const filterByProject = (
  runs: readonly RunRecord[],
  repo: string | null,
): readonly RunRecord[] => (repo === null ? runs : runs.filter((run) => run.repo === repo));
