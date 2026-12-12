import type { RunRecord, Sandbox } from '#/run-view';

export type {
  AreaWait,
  DeviceAction,
  DeviceActionName,
  LimitWait,
  MachineWatch,
  PassReason,
  ReviewFinding,
  RunAction,
  RunBase,
  RunBatch,
  RunDiff,
  RunIssue,
  RunLineage,
  RunNote,
  RunPass,
  RunPhase,
  RunPhaseEntry,
  RunRecord,
  RunSwitch,
  RunResume,
  RunReview,
  RunStatus,
  RunWait,
  Sandbox,
  Usage,
} from '#/run-view';
// Mirrors /api/follow-ups: an open hitl issue with the checks only a person can make.
export interface FollowUpItem {
  readonly repo: string;
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly runId: string | null;
  readonly criteria: readonly { readonly text: string; readonly done: boolean }[];
}

export interface FollowUpsPayload {
  readonly followUps: readonly FollowUpItem[];
}
export type { RunWork, WorkCommit, WorkPayload } from './work-types';

export interface RunsPayload {
  readonly runs: readonly RunRecord[];
}

export interface LogPayload {
  readonly lines: readonly string[];
}

// Mirrors UsageWindow and PlanUsage in src/usage/types.ts: the Claude plan usage last recorded.
export interface UsageWindow {
  readonly usedPercentage: number;
  readonly resetsAt: string;
}

export interface PlanUsage {
  readonly recordedAt: string;
  readonly fiveHour: UsageWindow | null;
  readonly sevenDay: UsageWindow | null;
}

// Mirrors QueueEntry and IssueQueue in src/queue/types.ts: a repo's agent-ready issues when last checked.
export type Priority = 'high' | 'normal' | 'low';

export interface QueueEntry {
  readonly number: number;
  readonly title: string;
  readonly url: string;
  readonly priority: Priority;
  readonly blockers: readonly number[];
}

export interface IssueQueue {
  readonly repo: string;
  readonly checkedAt: string;
  readonly ready: readonly QueueEntry[];
  readonly blocked: readonly QueueEntry[];
}

// Mirrors RunDefaults in src/shared/types.ts: what a config sets for each run.
export interface RunDefaults {
  readonly parallel: number;
  readonly budgetMs: number | null;
  readonly sandbox: Sandbox;
  readonly maxIterations: number;
  readonly model: string;
  readonly merge: boolean;
  readonly review: boolean;
  readonly reviewModel: string | null;
}

// Mirrors health() in src/dashboard/health.ts. Absent from a server before the server panel.
export interface ServerInfo {
  readonly startedAt: string;
  readonly reach: { readonly mode: 'local' | 'lan' | 'remote'; readonly urls: readonly string[] };
  readonly load: number;
  readonly cores: number;
}

export interface HealthPayload {
  readonly ok: true;
  readonly version: string;
  readonly installed: string;
  readonly outdated: boolean;
  readonly build?: string;
  readonly server?: ServerInfo;
}

export interface ProjectLinks {
  readonly repo: string;
  readonly readyIssuesUrl: string | null;
  // Null when its config can't be read. Absent from a server before the Settings view.
  readonly defaults?: Partial<RunDefaults> | null;
}

// Mirrors /api/projects: where each repo's agent-ready issues are, and its run defaults.
export interface ProjectsPayload {
  readonly projects: readonly ProjectLinks[];
}

// A repo's path to its agent-ready issues on GitHub.
export type ReadyIssues = Readonly<Record<string, string>>;
