import type { AgentName, PASS_REASON } from './constants.ts';
import type { PassEnd } from './pass-types.ts';
import type { PostReview, TrackReview } from './review-types.ts';
import type { MainChange } from './main-change.ts';
import type { RunOverlap } from './overlaps.ts';
import type { Outcome } from './outcome-types.ts';
import type { Job } from './types.ts';

export type PassReason = (typeof PASS_REASON)[keyof typeof PASS_REASON];

// What a runner says as an agent pass starts: why, and the prompt the agent gets.
export interface PassStart {
  readonly reason: PassReason;
  readonly prompt: string;
  // The agent and model the pass runs on. Absent when the run doesn't say.
  readonly agent?: AgentName;
  readonly model?: string;
}

// Records the pass while the work runs it.
export type TrackPass = <T>(pass: PassStart, work: () => Promise<T>) => Promise<T>;

// Records how the latest pass ended, once the runner knows: after its checks, if any.
export type TrackPassEnd = (end: PassEnd) => Promise<void>;

// A check the run starts: its command, and its 1-based place among the run's checks.
export interface CheckStart {
  readonly command: string;
  readonly number: number;
  readonly total: number;
}

// The run holds back, and says why: a check slot, or the machine's load.
export type TrackWait = (why: string) => Promise<void>;

export type TrackCheck = (check: CheckStart) => Promise<void>;

// The agent printed a line. text is its latest step, or null when the line names none.
export type TrackActivity = (text: string | null) => void;

export interface RunContext {
  readonly signal: AbortSignal;
  readonly trackPass: TrackPass;
  readonly trackPassEnd: TrackPassEnd;
  readonly trackCheck: TrackCheck;
  readonly trackWait: TrackWait;
  readonly trackReview: TrackReview;
  readonly trackActivity: TrackActivity;
  // Absent for a run with no pull request to review on.
  readonly postReview?: PostReview;
  // Takes the pull requests that merged into main since the last call. Absent: nothing reports them.
  readonly mainChanges?: () => Promise<readonly MainChange[]>;
  // The running runs that change the same files as this one. Absent when nothing compares them.
  readonly overlaps?: () => Promise<readonly RunOverlap[]>;
  // Whether a check fails on a base commit, from the preflight's stored result. Null when it has
  // none. Absent: nothing reads it, and the run checks the base commit itself.
  readonly baseCheck?: (input: { sha: string; command: string }) => Promise<boolean | null>;
}

export type Runner = (job: Job, context: RunContext) => Promise<Outcome>;

// One agent pass on a prompt, in the job's sandbox. Resolves to what the agent printed.
export type Asker = (request: { job: Job; prompt: string }, signal: AbortSignal) => Promise<string>;

// Merges base, such as origin/main, into a finished job's branch in a fresh sandbox, and runs its
// checks. A conflict or a failed check gets one agent pass. Throws the reason when it still fails.
export type Updater = (input: { job: Job; base: string }, signal: AbortSignal) => Promise<void>;

export interface PreflightFailure {
  readonly command: string;
  readonly output: string;
}

// Runs the job's checks once on the base branch, in a fresh sandbox, before a batch starts.
// Resolves to the first check that fails, or null when they all pass.
export type Preflight = (job: Job, signal: AbortSignal) => Promise<PreflightFailure | null>;
