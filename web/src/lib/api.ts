import type { StoredReport } from '#/report';

import type { MachinePayload } from './machine-types';
import type { PullStates } from './open-branches';
import type {
  FollowUpItem,
  FollowUpsPayload,
  HealthPayload,
  LogPayload,
  ProjectLinks,
  ProjectsPayload,
  ReadyIssues,
  RunRecord,
  RunsPayload,
  RunWork,
  WorkPayload,
} from './types';

export const RUNS_URL = '/api/runs';
export const EVENTS_URL = '/api/events';
export const HEALTH_URL = '/api/health';
export const MACHINE_URL = '/api/machine';
export const PROJECTS_URL = '/api/projects';
export const REPORTS_URL = '/api/reports';
export const FOLLOW_UPS_URL = '/api/follow-ups';
export const PULLS_URL = '/api/pulls';
export const LOG_LINES = 400;

export class HttpError extends Error {
  readonly status: number;

  constructor(response: { readonly url: string; readonly status: number }) {
    super(`GET ${response.url}: ${response.status}`);
    this.name = 'HttpError';
    this.status = response.status;
  }
}

export type Failure = 'unauthorized' | 'offline';

// A 401 means the page lacks the dashboard's token (`--lan`); anything else, no server.
export const classifyFailure = (error: unknown): Failure =>
  error instanceof HttpError && error.status === 401 ? 'unauthorized' : 'offline';

const getJson = async <T>(url: string, signal: AbortSignal): Promise<T> => {
  const response = await fetch(url, { signal, headers: { accept: 'application/json' } });
  if (!response.ok) {
    throw new HttpError({ url, status: response.status });
  }
  return (await response.json()) as T;
};

export const parseRunsEvent = (data: string): readonly RunRecord[] =>
  (JSON.parse(data) as RunsPayload).runs;

export const fetchRuns = async (signal: AbortSignal): Promise<readonly RunRecord[]> =>
  (await getJson<RunsPayload>(RUNS_URL, signal)).runs;

export const logUrl = (options: { readonly id: string; readonly lines: number }): string =>
  `${RUNS_URL}/${encodeURIComponent(options.id)}/log?lines=${options.lines}`;

export const fetchLog = async (options: {
  readonly id: string;
  readonly signal: AbortSignal;
}): Promise<readonly string[]> =>
  (await getJson<LogPayload>(logUrl({ id: options.id, lines: LOG_LINES }), options.signal)).lines;

export const fetchWork = async (options: {
  readonly id: string;
  readonly signal: AbortSignal;
}): Promise<RunWork | null> =>
  (await getJson<WorkPayload>(`${RUNS_URL}/${encodeURIComponent(options.id)}/work`, options.signal))
    .work;

export const fetchHealth = (signal: AbortSignal): Promise<HealthPayload> =>
  getJson<HealthPayload>(HEALTH_URL, signal);

export const fetchReports = async (signal: AbortSignal): Promise<readonly StoredReport[]> =>
  (await getJson<{ readonly reports: readonly StoredReport[] }>(REPORTS_URL, signal)).reports;

export const NO_MACHINE: MachinePayload = {
  maxAgents: null,
  defaults: {},
  watches: [],
  usage: null,
  queues: [],
  projects: [],
  batchQueues: [],
};

// A server from before the control rail answers without these fields.
export const fetchMachine = async (signal: AbortSignal): Promise<MachinePayload> => {
  const body = await getJson<Partial<MachinePayload>>(MACHINE_URL, signal);
  return {
    ...(typeof body.machineName === 'string' ? { machineName: body.machineName } : {}),
    ...(typeof body.theme === 'string' ? { theme: body.theme } : {}),
    ...(typeof body.reportAt === 'string' ? { reportAt: body.reportAt } : {}),
    maxAgents: typeof body.maxAgents === 'number' ? body.maxAgents : NO_MACHINE.maxAgents,
    defaults:
      typeof body.defaults === 'object' && body.defaults !== null
        ? body.defaults
        : NO_MACHINE.defaults,
    watches: Array.isArray(body.watches) ? body.watches : NO_MACHINE.watches,
    usage: typeof body.usage === 'object' && body.usage !== null ? body.usage : NO_MACHINE.usage,
    queues: Array.isArray(body.queues) ? body.queues : NO_MACHINE.queues,
    projects: Array.isArray(body.projects) ? body.projects : NO_MACHINE.projects,
    batchQueues: Array.isArray(body.batchQueues) ? body.batchQueues : NO_MACHINE.batchQueues,
    ...(Array.isArray(body.refusals) ? { refusals: body.refusals } : {}),
  };
};

export const fetchProjectLinks = async (signal: AbortSignal): Promise<readonly ProjectLinks[]> => {
  const body = await getJson<Partial<ProjectsPayload>>(PROJECTS_URL, signal);
  return Array.isArray(body.projects) ? body.projects : [];
};

export const fetchFollowUps = async (signal: AbortSignal): Promise<readonly FollowUpItem[]> => {
  const body = await getJson<Partial<FollowUpsPayload>>(FOLLOW_UPS_URL, signal);
  return Array.isArray(body.followUps) ? body.followUps : [];
};

export const fetchPulls = async (signal: AbortSignal): Promise<PullStates> => {
  const body = await getJson<{ readonly pulls?: PullStates }>(PULLS_URL, signal);
  return typeof body.pulls === 'object' && body.pulls !== null ? body.pulls : {};
};

// Only repos with a GitHub remote get a link.
export const fetchProjects = async (signal: AbortSignal): Promise<ReadyIssues> =>
  Object.fromEntries(
    (await getJson<ProjectsPayload>(PROJECTS_URL, signal)).projects.flatMap(
      ({ repo, readyIssuesUrl }) => (readyIssuesUrl === null ? [] : [[repo, readyIssuesUrl]]),
    ),
  );
