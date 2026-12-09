import type { RUN_FILE_VERSION, RUN_ORIGIN, RUN_PHASE, RUN_STATUS, SANDBOX } from './constants.ts';
import type { Review, ReviewFinding, RunReview } from './review-types.ts';
import type { RunBudget } from './cause-types.ts';
import type { RunWait } from './wait-types.ts';
import type { FailFirst, FailFirstResult } from './fail-first-types.ts';
import type { ContextLimit, RunPass } from './pass-types.ts';
import type { Earlier, RunHandoff, RunNote } from './handoff-types.ts';
import type { RunDiff } from './diff-types.ts';
export type SandboxKind = (typeof SANDBOX)[keyof typeof SANDBOX];

export interface RunDefaults {
  readonly parallel: number;
  readonly budgetMs: number | null;
  readonly sandbox: SandboxKind;
  readonly maxIterations: number;
  readonly model: string;
  // Merge runs that finish with commits and pass their checks: issue runs on GitHub, brief runs
  // into the branch the repo has checked out.
  readonly merge: boolean;
  // A reviewer agent reads each run that passes its checks, before it lands.
  readonly review: boolean;
  // The reviewer's model. Null means the run's own model.
  readonly reviewModel: string | null;
  // A pass whose context grows past this hands off to a fresh agent. Absent means off.
  readonly contextLimit?: ContextLimit;
}

export interface CliArgs {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly overrides: Partial<RunDefaults>;
  readonly issues: readonly number[] | null;
  // False with --no-keep-awake, null when the flag isn't given.
  readonly keepAwake: false | null;
  // An existing branch to work on instead of a new one, for a single task.
  readonly branch: string | null;
  // Keep checking GitHub for ready issues until the budget runs out or the watch is stopped.
  readonly watch: boolean;
  // Null when the flag isn't given.
  readonly pollMs: number | null;
  readonly dailyBudgetMs: number | null;
  // With --triage, a triage pass labels issues before the ready ones are read.
  readonly triage: boolean;
  // Open pull requests to adopt, with --pr.
  readonly pulls: readonly number[] | null;
  // Adopt an open pull request from any branch, not only sandwright/ ones.
  readonly adoptAny: boolean;
  // Run issues named with --issues even when a blocker is still open.
  readonly ignoreBlockers: boolean;
  // Start the batch without first running its checks on the base branch.
  readonly skipPreflight: boolean;
}

export interface RunPlan extends RunDefaults {
  readonly briefs: readonly string[];
  readonly repo: string;
  readonly setup: readonly string[];
  readonly beforeRun: readonly string[];
  readonly afterRun: readonly string[];
  readonly checks: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  // Null when the project turns the step off, or has no command to run its tests.
  readonly failFirst: FailFirst | null;
}

export interface IssueRef {
  readonly number: number;
  readonly title: string;
  readonly url?: string;
  // Its area:<name> labels. Absent for a run without an issue, and in records written before areas.
  readonly areas?: readonly string[];
  // Labelled refactor: its change shouldn't change behaviour, so it skips the fail-first step.
  readonly refactor?: boolean;
}

// An open pull request a run works on, pushing to its branch instead of opening a new one.
export interface PullRef {
  readonly number: number;
  readonly url: string;
  readonly branch: string;
}

export interface Job {
  readonly name: string;
  readonly repo: string;
  readonly brief: string;
  readonly branch: string;
  readonly model: string;
  readonly maxIterations: number;
  readonly logPath: string;
  readonly skillsDir: string | null;
  readonly claudeHome: string;
  readonly toolchainMounts: readonly string[];
  readonly setup: readonly string[];
  // Run on the host, before the agent starts and after the run ends, however it ends.
  readonly beforeRun?: readonly string[];
  readonly afterRun?: readonly string[];
  // Run in the sandbox each time the agent says it's done; a failure starts its next pass.
  readonly checks: readonly string[];
  readonly copyToWorktree: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  readonly sandbox: SandboxKind;
  readonly promptArgs: Readonly<Record<string, string>>;
  readonly issue: IssueRef | null;
  // The open pull request it adopted, whose branch it works on, or null for a fresh branch.
  readonly pull: PullRef | null;
  readonly review: boolean;
  readonly reviewModel: string;
  // A continued run's last findings, for its first pass to fix. Absent or empty for any other run.
  readonly findings?: readonly ReviewFinding[];
  readonly failFirst: FailFirst | null;
  readonly contextLimit?: ContextLimit;
  // What the run or attempt before this one left. Absent for a task's first run.
  readonly earlier?: Earlier;
  // The note a continue gave, for this run's first pass. Absent without one.
  readonly note?: RunNote;
}

export interface Usage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface Outcome {
  readonly commits: number;
  // Tokens the agent reported over its passes, when it reports any.
  readonly usage?: Usage;
  readonly completed: boolean;
  // The check still failing when an agent that said it was done ran out of passes.
  readonly failedCheck?: string;
  // Each review round, in order, when the run was reviewed.
  readonly reviews?: readonly Review[];
  // The reviewer still asked for changes when its rounds or the passes ran out.
  readonly reviewNotPassed?: boolean;
  // A change to a guarded path the reviewer approved, for a person to apply. Holds the run unpublished.
  readonly proposal?: string;
  // The fail-first step's last result. Absent when the step was skipped.
  readonly failFirst?: FailFirstResult;
  // What the agent said it needs to finish, when it stopped as blocked. Agent text: untrusted.
  readonly blocked?: string;
}

// The agent vendor's plan limit stopped a pass. resetAt is null when the agent gave no time.
export interface PlanLimit {
  readonly resetAt: string | null;
}

export interface ToolchainAccess {
  readonly env: Readonly<Record<string, string>>;
  readonly mounts: readonly string[];
}

export interface SetupPaths {
  readonly skillsDir: string | null;
  readonly claudeHome: string;
  readonly logsDir: string;
  readonly toolchain: ToolchainAccess;
}

export type RunStatus = (typeof RUN_STATUS)[keyof typeof RUN_STATUS];

// The commit a run started from, and the branch the repo had checked out then.
export interface RunBase {
  readonly branch: string;
  readonly sha: string;
}

export interface RunBatch {
  // 1-based, in the order the batch queued its runs.
  readonly position: number;
  readonly size: number;
  readonly merge: boolean;
  readonly budgetEndsAt: string | null;
  // Null without a budget, and in records written before it was kept.
  readonly budget: RunBudget | null;
}

export type RunOrigin = (typeof RUN_ORIGIN)[keyof typeof RUN_ORIGIN];

export type LineageKind = 'retry' | 'continue';

export interface RunLineage {
  readonly kind: LineageKind;
  readonly runId: string;
}

// A run sandwright resume started after its batch's process ended without finishing.
export interface RunResume {
  // How many times in a row this task was resumed.
  readonly count: number;
  // From the old process's last word to the resume.
  readonly gapMs: number;
}

export type RunPhase = (typeof RUN_PHASE)[keyof typeof RUN_PHASE];

export interface RunPhaseEntry {
  readonly phase: RunPhase;
  readonly since: string;
}

// The dashboard reads these from disk. Its UI mirrors the fields, so rename none of them.
export interface RunRecord {
  // The run file's format. A reader skips a version it doesn't know.
  readonly version: typeof RUN_FILE_VERSION;
  readonly id: string;
  // The agent's name, as in claude-code.
  readonly agent: string;
  // The agent's session as of the last pass's end. Null before the first pass ends.
  readonly sessionId: string | null;
  // Where the run's branch is checked out, and where its session resumes.
  readonly worktree: string;
  // When sandwright last wrote the file.
  readonly updatedAt: string;
  readonly batchId: string;
  readonly name: string;
  readonly repo: string;
  readonly branch: string;
  readonly brief: string;
  readonly model: string;
  readonly sandbox: SandboxKind;
  readonly maxIterations: number;
  readonly issue: IssueRef | null;
  readonly status: RunStatus;
  readonly queuedAt: string;
  readonly startedAt: string | null;
  readonly finishedAt: string | null;
  readonly commits: number | null;
  readonly error: string | null;
  readonly prUrl: string | null;
  readonly logPath: string;
  readonly pid: number;
  // Null in records written before these fields existed.
  readonly issueUrl: string | null;
  readonly base: RunBase | null;
  readonly batch: RunBatch | null;
  readonly lineage: RunLineage | null;
  readonly resume: RunResume | null;
  // Null in records written before origins were.
  readonly origin: RunOrigin | null;
  readonly usage: Usage | null;
  // Set by sandwright resolve: the run was handled, so it no longer needs attention.
  readonly resolvedAt: string | null;
  readonly resolvedReason: string | null;
  // When a paused run resumes. Null when not paused, or when the agent gave no reset time.
  readonly resumesAt: string | null;
  // Null and empty before the first pass, and in records written before passes were.
  readonly currentPass: number | null;
  readonly passes: readonly RunPass[];
  // Null before the run starts, and in records written before phases were.
  readonly phase: RunPhase | null;
  readonly phaseSince: string | null;
  // The check running, as in "npm test, 2 of 3". Null outside checking.
  readonly phaseDetail: string | null;
  readonly timeline: readonly RunPhaseEntry[];
  // When the agent last printed, and its latest step as one line.
  readonly lastActivityAt: string | null;
  readonly activity: string | null;
  // Why a queued run waits. Null once it starts, or when nothing holds it.
  readonly waitingFor: RunWait | null;
  // Each review round, in order. Empty before the first, and in records written before reviews.
  readonly reviews: readonly RunReview[];
  // The reviewer's model. Null when the run has no reviewer, and in records written before it.
  readonly reviewModel: string | null;
  // A change to a guarded path the reviewer approved, for a person to apply. Agent text: untrusted.
  // Null without one, and in records written before proposals were.
  readonly proposal: string | null;
  // The fail-first step's last result. Null when it was skipped, and in records written before it.
  readonly failFirst: FailFirstResult | null;
  // The latest handoff note, and the check that failed the latest pass. Agent text: untrusted.
  // Null before the first pass ends, and in records written before handoff notes were.
  readonly handoff: RunHandoff | null;
  // The note a continue gave. The first pass that started after addedAt got it.
  // Null without one, and in records written before notes were.
  readonly note: RunNote | null;
  // What the branch changed against its base, as of the latest pass's end.
  // Null before the first pass ends, when git can't tell, and in records written before.
  readonly diff: RunDiff | null;
}
