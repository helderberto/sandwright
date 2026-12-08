import {
  badgeColor,
  badgeLetters,
  cardOf,
  outcomeStrip,
  type RunOutcome,
  type ProjectState,
} from './project-card.ts';
import { livePins } from './live-pins.ts';
import { listProjects, type Project } from './project-labels.ts';

export { listProjects };
import { isActive, summarize } from './runs.ts';
import type { MachineWatch, RunRecord } from './types.ts';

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
  readonly state: ProjectState;
  readonly line: string;
  readonly outcomes: readonly RunOutcome[];
  readonly badge: { readonly letters: string; readonly color: string };
}

export interface RailInput {
  readonly runs: readonly RunRecord[];
  readonly now: number;
  readonly watches?: readonly MachineWatch[];
  readonly timeZone?: string;
}

const QUIET_MS = 7 * 24 * 60 * 60 * 1000;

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
  input,
}: {
  readonly project: Project;
  readonly input: RailInput;
}): ProjectActivity => {
  const { now, timeZone } = input;
  const runs = filterByProject(input.runs, project.repo);
  const summary = summarize(runs);
  const watch =
    input.watches?.find((candidate) => runs.some((run) => run.batchId === candidate.batchId)) ??
    null;
  return {
    ...project,
    running: summary.running,
    queued: summary.queued,
    attention: summary.attention,
    batch: currentBatch(runs),
    lastActive: summary.running > 0 ? new Date(now).toISOString() : latest(runs),
    ...cardOf({ runs, context: { now, watch, ...(timeZone === undefined ? {} : { timeZone }) } }),
    outcomes: outcomeStrip(runs),
    badge: { letters: badgeLetters(project.label), color: badgeColor(project.repo) },
  };
};

// Every repo with runs, with what each is doing.
export const projectsFrom = (input: RailInput): readonly ProjectActivity[] =>
  listProjects(input.runs).map((project) => activityOf({ project, input }));

type StateGroup = 'attention' | 'active' | 'idle' | 'quiet';

export type GroupKey = 'pinned' | StateGroup;

export interface ProjectGroup {
  readonly key: GroupKey;
  readonly title: string;
  readonly projects: readonly ProjectActivity[];
}

const GROUP_KEYS: readonly StateGroup[] = ['attention', 'active', 'idle', 'quiet'];

const GROUP_TITLES: Readonly<Record<StateGroup, string>> = {
  attention: 'Needs you',
  active: 'Active',
  idle: 'Idle',
  quiet: 'Quiet',
};

const byLatest = (a: ProjectActivity, b: ProjectActivity) =>
  b.lastActive.localeCompare(a.lastActive);

const GROUP_ORDER: Readonly<
  Record<StateGroup, (a: ProjectActivity, b: ProjectActivity) => number>
> = {
  attention: (a, b) => b.attention - a.attention,
  active: () => 0,
  idle: byLatest,
  quiet: byLatest,
};

const groupOf = (project: ProjectActivity, now: number): StateGroup => {
  if (project.state === 'attention') {
    return 'attention';
  }
  if (project.state !== 'idle') {
    return 'active';
  }
  return now - Date.parse(project.lastActive) > QUIET_MS ? 'quiet' : 'idle';
};

// The rail's groups in order, each only when it has projects. Pinned ones come first, as pinned.
export const groupProjects = ({
  projects,
  now,
  pins = [],
}: {
  readonly projects: readonly ProjectActivity[];
  readonly now: number;
  readonly pins?: readonly string[];
}): readonly ProjectGroup[] => {
  const pinned = livePins({ pins, repos: projects.map((project) => project.repo) }).flatMap(
    (repo) => projects.filter((project) => project.repo === repo),
  );
  const rest = projects.filter((project) => !pins.includes(project.repo));
  return [
    { key: 'pinned' as const, title: 'Pinned', projects: pinned },
    ...GROUP_KEYS.map((key) => ({
      key,
      title: GROUP_TITLES[key],
      projects: rest.filter((project) => groupOf(project, now) === key).toSorted(GROUP_ORDER[key]),
    })),
  ].filter((group) => group.projects.length > 0);
};

// Every repo in the order the rail lists it, for stepping through projects.
export const railOrder = (
  input: RailInput & { readonly pins: readonly string[] },
): readonly string[] =>
  groupProjects({ projects: projectsFrom(input), now: input.now, pins: input.pins }).flatMap(
    (group) => group.projects.map((project) => project.repo),
  );

// All projects' totals: "2 running · 9 need you".
export const railTotals = (projects: readonly ProjectActivity[]): string => {
  const running = projects.reduce((sum, project) => sum + project.running, 0);
  const attention = projects.reduce((sum, project) => sum + project.attention, 0);
  return [
    running > 0 ? `${running} running` : '',
    attention > 0 ? `${attention} ${attention === 1 ? 'needs' : 'need'} you` : '',
  ]
    .filter((part) => part !== '')
    .join(' · ');
};

export const filterByProject = (
  runs: readonly RunRecord[],
  repo: string | null,
): readonly RunRecord[] => (repo === null ? runs : runs.filter((run) => run.repo === repo));
