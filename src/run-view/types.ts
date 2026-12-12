import type { RunBudget, RunDiff, RunNote, RunOrigin, RunStatus, RunTriage } from '#/shared';

export type { RunDiff, RunNote, RunStatus };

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
  | 'fail';

export interface RunIssue {
  readonly number: number;
  readonly title: string;
}

export interface RunBase {
  readonly branch: string;
  readonly sha: string;
}

export interface RunBatch {
  readonly position: number;
  readonly size: number;
  readonly merge: boolean;
  readonly budgetEndsAt: string | null;
  readonly budget: RunBudget | null;
}

export interface RunLineage {
  readonly kind: 'retry' | 'continue';
  readonly runId: string;
}

// A run sandwright resume started after a restart or crash ended its batch's process.
export interface RunResume {
  readonly count: number;
  readonly gapMs: number;
}

export interface Usage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export type RunPhase = 'setup' | 'working' | 'checking' | 'reviewing' | 'waiting';

export interface RunPhaseEntry {
  readonly phase: RunPhase;
  readonly since: string;
}

export interface LimitWait {
  readonly reason: 'parallel' | 'machine';
  readonly limit: number;
}

// The run on issue holder has the area, so this run waits for it to end.
export interface AreaWait {
  readonly reason: 'area';
  readonly area: string;
  readonly holder: number;
}

// An open sandwright pull request has the area, so this run waits for it to merge or close.
export interface PullWait {
  readonly reason: 'pull';
  readonly area: string;
  readonly pull: number;
}

// The batch's checks on the base branch run first.
export interface PreflightWait {
  readonly reason: 'preflight';
}

export type RunWait = LimitWait | AreaWait | PullWait | PreflightWait;

export type PassReason = 'first' | 'check-failed' | 'review-changes' | 'continue' | 'handoff';

// Agent text: masked by the server, shown as untrusted content.
export interface ReviewFinding {
  readonly file: string;
  readonly line: number | null;
  readonly problem: string;
}

export interface RunReview {
  readonly round: number;
  readonly at: string;
  readonly verdict: 'approve' | 'changes';
  readonly findings: readonly ReviewFinding[];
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

export interface RunSwitch {
  readonly from: string;
  readonly to: string;
  readonly reason: string;
  readonly at: string;
  // The passes before it: the next agent's start at afterPass + 1.
  readonly afterPass: number;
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
  // What checking main found after the run's pull request merged. Null or absent when it wasn't.
  readonly mainCheck?: {
    readonly passed: boolean;
    readonly failed: string | null;
    readonly revert: string | null;
    readonly held: 'person' | 'red' | null;
  } | null;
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
  // Each handover along the fallback chain, in order. Absent from older servers.
  readonly switches?: readonly RunSwitch[];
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
