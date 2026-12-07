import type { RunBudget, RunDiff, RunNote, RunOrigin, RunStatus, RunTriage } from '#/shared';

export type { RunDiff, RunNote, RunStatus };

export type Sandbox = 'seatbelt' | 'bwrap';

export type RunAction =
  'stop' | 'stopBatch' | 'retry' | 'continue' | 'discard' | 'resolve' | 'unresolve' | 'approve';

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

export type RunPhase = 'setup' | 'working' | 'checking' | 'reviewing';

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

export type RunWait = LimitWait | AreaWait;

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

// Mirrors the record `sandwright dashboard` serves; keep it in step with the back end.
export interface RunRecord {
  readonly id: string;
  readonly batchId: string;
  readonly name: string;
  readonly repo: string;
  readonly branch: string;
  readonly brief: string;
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
  readonly reviewModel: string | null;
  readonly proposal: string | null;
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
}

export interface RunsPayload {
  readonly runs: readonly RunRecord[];
}

export interface LogPayload {
  readonly lines: readonly string[];
}

export interface WorkCommit {
  readonly sha: string;
  readonly subject: string;
}

export interface RunWork {
  readonly baseBranch: string;
  readonly commits: readonly WorkCommit[];
  readonly files: number;
  readonly added: number;
  readonly removed: number;
}

export interface WorkPayload {
  readonly work: RunWork | null;
}

export interface MachineWatch {
  readonly batchId: string;
  readonly nextCheckAt: string | null;
  readonly repo: string;
  readonly dailyBudgetMs: number | null;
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

// Mirrors /api/machine: the agent cap, the machine's run defaults, the live watches, plan usage and queues.
export interface MachinePayload {
  readonly maxAgents: number | null;
  readonly defaults: Partial<RunDefaults>;
  readonly watches: readonly MachineWatch[];
  readonly usage: PlanUsage | null;
  readonly queues: readonly IssueQueue[];
}

export interface HealthPayload {
  readonly ok: true;
  readonly version: string;
  readonly installed: string;
  readonly outdated: boolean;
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
