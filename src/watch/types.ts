import type { StalePull } from '#/catch-up';
import type { Chore } from '#/chores';
import type { Exec } from '#/exec';
import type { Issue, ReadyQueue } from '#/issues';
import type { LabelNames } from '#/labels';

export interface PickedIssue {
  readonly issue: Issue;
  // Its run failed earlier in this watch.
  readonly retry: boolean;
  // Its last run stopped on the machine, so it waits for the machine to pass its checks.
  readonly afterMachineStop?: boolean;
}

export interface Attempt {
  readonly issue: number;
  readonly ok: boolean;
  // The run stopped on the machine, not on the task. It retries without using up the issue's attempts.
  readonly machine?: boolean;
  // When the attempt ended, in ms since the epoch.
  readonly at?: number;
}

export interface PickedPull {
  readonly stale: StalePull;
  // Its catch-up failed earlier on the same default branch commit.
  readonly retry: boolean;
}

export interface PullAttempt {
  readonly pull: number;
  // The default branch commit it caught up with.
  readonly head: string;
  readonly ok: boolean;
}

// Keeps open pull requests current: checked at the start, then each time the default branch moves.
export interface CatchUp<R> {
  readonly head: () => Promise<string>;
  readonly stale: () => Promise<readonly StalePull[]>;
  readonly start: (pick: PickedPull) => Promise<R>;
}

// Agent time, counted on the local day a run finished.
export interface Usage {
  readonly day: string;
  readonly ms: number;
}

// Resolves when the time is up or the signal aborts, never rejecting.
export type Sleep = (input: { ms: number; signal: AbortSignal }) => Promise<void>;

// A chore the watch tried, and when.
export interface ChoreAttempt {
  readonly brief: string;
  readonly at: Date;
}

// Briefs that run on a schedule, once their period begins.
export interface Chores<R> {
  // The chores due now: not started this period, no pull request open. A chore this watch tried
  // counts as started, whether or not a run came of it. Rejects when GitHub fails.
  readonly due: (attempts: readonly ChoreAttempt[]) => Promise<readonly Chore[]>;
  readonly start: (chore: Chore) => Promise<R>;
}

export interface WatchOptions<R> {
  readonly gh: Exec;
  readonly labels: LabelNames;
  readonly start: (pick: PickedIssue) => Promise<R>;
  readonly succeeded: (result: R) => boolean;
  // Whether a run ended on the machine, such as a stopped VM, not on its task. It retries on its own.
  readonly machineStop?: (result: R | Error) => boolean;
  // Asked before a retry after a machine stop: true once the machine passes its doctor checks.
  // Never rejects.
  readonly machineReady?: () => Promise<boolean>;
  // Told when machine stops won't clear: an issue used up its retries, or the machine failed its
  // checks for MACHINE_DOWN_MS. Names the issue that used up its retries, null for the machine. Never rejects.
  readonly onMachineStall?: (stall: { readonly issue: number | null }) => Promise<void>;
  readonly limit: number;
  readonly pollMs: number;
  readonly dailyBudgetMs: number | null;
  readonly signal: AbortSignal;
  readonly warn: (message: string) => void;
  readonly sleep?: Sleep;
  readonly catchUp?: CatchUp<R>;
  // Due chores take the slots issues leave free.
  readonly chores?: Chores<R>;
  // A pass that learns from finished runs. It takes a free slot, one at a time, and counts toward
  // the daily budget. It never rejects.
  readonly lessons?: (() => Promise<void>) | undefined;
  // Told the time of the next check before each wait, so the dashboard can show it.
  readonly onNextCheck?: (at: string) => void;
  // Runs at each check, before the ready issues are read. It warns of its own failures.
  // The issues it returns run elsewhere, such as a continued blocked run: none starts here.
  readonly onCheck?: () => Promise<readonly number[]>;
  // Asked before each check: true starts nothing new until it turns false. It never rejects.
  readonly paused?: () => Promise<boolean>;
  // Issues a run in another process already holds, such as a resumed run or a dashboard continue.
  readonly liveElsewhere?: () => Promise<readonly number[]>;
  // Told the agent-ready issues each poll found, in run order, so the dashboard can show Up next.
  readonly onQueue?: (queue: ReadyQueue) => void;
}

export type Task =
  | { readonly kind: 'issue'; readonly number: number; readonly areas: readonly string[] }
  | { readonly kind: 'chore'; readonly brief: string }
  | { readonly kind: 'lesson' }
  | {
      readonly kind: 'pull';
      readonly number: number;
      readonly head: string;
      readonly issues: readonly number[];
    };

export interface Settled<R> {
  readonly task: Task;
  readonly startedAt: number;
  readonly result: R | Error;
}

export interface Running<R> {
  readonly task: Task;
  readonly settled: Promise<Settled<R>>;
}

export interface WatchState<R> {
  readonly running: readonly Running<R>[];
  readonly attempts: readonly Attempt[];
  readonly usage: readonly Usage[];
  readonly results: readonly (R | Error)[];
  // The default branch commit the stale pull requests were read against, null before the first.
  readonly head: string | null;
  readonly stale: readonly StalePull[];
  readonly pullAttempts: readonly PullAttempt[];
  // When the machine first failed its checks with a retry waiting, in ms since the epoch.
  // Null while it passes, or after the watch said it stalled.
  readonly machineDownSince: number | null;
  // Whether the project was paused at the last check, so a lifted pause is seen once.
  readonly held: boolean;
  readonly choreAttempts: readonly ChoreAttempt[];
  // When the last lesson pass started, in ms since the epoch: one starts per poll at most.
  readonly lessonAt: number | null;
}
