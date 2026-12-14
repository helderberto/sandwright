import type {
  AreaWait,
  LimitWait,
  PassReason,
  PreflightWait,
  PullWait,
  ReviewFinding,
  RunBase,
  RunBatch,
  RunDiff,
  RunLineage,
  RunNote,
  RunOrigin,
  RunPhase,
  RunPhaseEntry,
  RunResume,
  RunReview,
  RunStatus,
  RunTriage,
  RunWait,
  Usage,
} from '#/shared';

export type {
  AreaWait,
  LimitWait,
  PassReason,
  PreflightWait,
  PullWait,
  ReviewFinding,
  RunBase,
  RunBatch,
  RunDiff,
  RunLineage,
  RunNote,
  RunPhase,
  RunPhaseEntry,
  RunResume,
  RunReview,
  RunStatus,
  RunWait,
  Usage,
};

export type DeviceActionName = 'continue' | 'retry' | 'resolve' | 'stop';

// An action a paired device took on a run.
export interface DeviceAction {
  readonly runId: string;
  readonly action: DeviceActionName;
  readonly device: string;
  readonly at: string;
}

export type Sandbox = 'seatbelt' | 'bwrap' | 'sandwright';

export type RunAction =
  | 'stop'
  | 'stopBatch'
  | 'retry'
  | 'continue'
  | 'discard'
  | 'resolve'
  | 'unresolve'
  | 'approve'
  | 'ready'
  | 'close'
  | 'fail';

export interface RunIssue {
  readonly number: number;
  readonly title: string;
}

export interface RunPass {
  readonly number: number;
  readonly reason: PassReason;
  readonly prompt: string;
  readonly startedAt: string;
  readonly endedAt: string | null;
  // In US dollars at list price. Absent when the agent reported none.
  readonly costUsd?: number;
}

// Mirrors the record `sandwright dashboard` serves; keep it in step with the back end.
export interface RunRecord {
  readonly id: string;
  readonly batchId: string;
  readonly name: string;
  readonly repo: string;
  // Where the run's worktree is: .sandwright/worktrees/, or .sandcastle/worktrees/ for older runs.
  readonly worktree: string;
  readonly branch: string;
  readonly brief: string;
  // Null for a run recorded before agents were chosen: it ran Claude Code.
  readonly agent: string | null;
  readonly model: string;
  readonly sandbox: Sandbox;
  readonly maxIterations: number;
  readonly issue: RunIssue | null;
  readonly status: RunStatus;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly commits: number | null;
  readonly error: string | null;
  readonly prUrl: string | null;
  readonly logPath: string;
  readonly pid: number;
  readonly issueUrl: string | null;
  readonly base: RunBase | null;
  readonly batch: RunBatch | null;
  readonly lineage: RunLineage | null;
  readonly resume: RunResume | null;
  // Null for a run recorded before origins were.
  readonly origin: RunOrigin | null;
  readonly usage: Usage | null;
  readonly resolvedAt: string | null;
  readonly resolvedReason: string | null;
  readonly resumesAt: string | null;
  readonly currentPass: number | null;
  readonly passes: readonly RunPass[];
  readonly phase: RunPhase | null;
  readonly phaseSince: string | null;
  readonly phaseDetail: string | null;
  readonly timeline: readonly RunPhaseEntry[];
  readonly lastActivityAt: string | null;
  readonly activity: string | null;
  readonly waitingFor: RunWait | null;
  readonly reviews: readonly RunReview[];
  readonly reviewAgent: string | null;
  readonly reviewModel: string | null;
  readonly proposal: string | null;
  // Set when keeping main green reverted the run's merge. Null or absent otherwise.
  readonly revert?: { readonly url: string; readonly reason: string; readonly at: string } | null;
  // What checking main found after the run's pull request merged. Null or absent when it wasn't.
  readonly mainCheck?: {
    readonly passed: boolean;
    readonly failed: string | null;
    readonly revert: string | null;
    readonly held: 'person' | 'red' | null;
  } | null;
  // Screenshots on the run's pull request. Absent without any, and in records written before.
  readonly evidence?: readonly { readonly name: string; readonly url: string }[];
  // How many of its new tests failed on the default branch. Null when that step was skipped.
  readonly failFirst: { readonly failed: number; readonly total: number } | null;
  // The note a continue gave, for the next pass. Null without one.
  readonly note: RunNote | null;
  // The latest handoff note, and the check that failed the latest pass. Agent text: untrusted.
  readonly handoff: {
    readonly note: string;
    readonly failedCheck: { readonly command: string; readonly output: string } | null;
  } | null;
  // The files the branch changed against its base, as of the latest pass. Paths are agent text.
  readonly diff: RunDiff | null;
  // Served by the dashboard, not stored: what the run allows right now.
  readonly allowedActions: readonly RunAction[];
  // Served by the dashboard, not stored: where the run stands among the runs of its task.
  readonly triage: RunTriage;
  readonly deviceActions?: readonly DeviceAction[];
  // Served by the dashboard, not stored: blocked issues waiting on this run, worded for a person.
  readonly stops?: readonly string[];
  // Served by the dashboard, not stored: files another running run changed too, worded for a person.
  readonly overlaps?: readonly string[];
}

export interface MachineWatch {
  readonly batchId: string;
  readonly nextCheckAt: string | null;
  readonly repo: string;
  readonly dailyBudgetMs: number | null;
}
