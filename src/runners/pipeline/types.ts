import type { GuardedChange } from '#/merge';
import type {
  AgentModel,
  AgentName,
  Decision,
  Earlier,
  FlakyTest,
  PassReason,
  PostedReview,
  Reply,
  MainChange,
  Review,
  ReviewFinding,
  RunNote,
  RunOverlap,
  Usage,
} from '#/shared';
import type { CheckFailure } from './checks-prompt.ts';

export interface Pass {
  readonly iterations: number;
  readonly commits: number;
  readonly completed: boolean;
  readonly usage?: Usage;
  // A change to a guarded path the agent proposed in its final message.
  readonly proposal?: string | null;
  // The author's answers to the review comments, from its <replies> block. Absent without one.
  readonly replies?: readonly Reply[];
  // Why the agent can't finish, from its <blocked> line. Absent or null when it isn't blocked.
  readonly blocked?: string | null;
  // Criteria only a person can check, from the agent's <needs-you> block. Absent or empty when none.
  readonly needsYou?: readonly string[];
  // The agent's context grew past the limit, so the pass ended for a fresh agent to carry on.
  readonly handoff?: boolean;
  // The agent's last context size in tokens. Absent or null when it reports none.
  readonly contextSize?: number | null;
  // What the pass cost in US dollars at list price. Absent when the agent reports none.
  readonly costUsd?: number;
  // The setting whose cap the agent hit, such as agent.maxTurns. Absent when it hit none.
  readonly capped?: string;
  // The agent's session in the pass's last iteration. Absent when the agent reports none.
  readonly sessionId?: string;
}

// What a fresh agent gets from the one it replaces: its note, the run's commits, and git status.
export interface HandoffState {
  readonly note: string;
  readonly log: string;
  readonly status: string;
}

// The part of a sandbox the loop needs: an agent pass, and a command run in the same sandbox.
export interface CheckSession {
  readonly run: (input: {
    prompt: string;
    maxIterations: number;
    // The pass's agent and model. Absent: the run's own.
    agent?: AgentName;
    model?: string;
  }) => Promise<Pass>;
  readonly exec: (command: string) => Promise<{ exitCode: number; output: string }>;
  // Runs the work when the machine has room for another run's checks.
  readonly turn: <T>(work: () => Promise<T>) => Promise<T>;
  // The diff of what the agent committed on its branch.
  readonly diff: () => Promise<string>;
  // A guarded path the branch changed since the run began, as the publish hold reads it. Null when none.
  readonly guarded: () => Promise<GuardedChange | null>;
  // What a read-only reviewer printed about the branch.
  readonly review: (proposal: string | null) => Promise<string>;
  // The run's new and changed test files, each run on the default branch's code.
  readonly failFirst: () => Promise<readonly TestOnBase[]>;
  // Reruns the test files a failed check named. The flaky tests when none is the branch's, else null.
  readonly flaky: (failure: CheckFailure) => Promise<readonly FlakyTest[] | null>;
  // Whether the failed check fails on the run's base commit too, so the branch isn't the cause.
  readonly failsOnBase: (failure: CheckFailure) => Promise<boolean>;
  readonly handoff: () => Promise<HandoffState>;
  // Removes the handoff note from the branch, so it never merges.
  readonly dropNote: () => Promise<void>;
}

export interface TestOnBase {
  readonly file: string;
  // The file ran and failed an assertion.
  readonly failed: boolean;
  // The file failed without a test failing: a missing import, a syntax error, or no tests collected.
  readonly unloadable?: boolean;
}

// What runWithChecks runs: the task, its checks, and what the run before it left.
export interface ChecksRun {
  readonly task: string;
  // The run's agent and model, and the steps a failed pass moves it on to. Absent: the sandbox's own.
  readonly agent?: AgentName;
  readonly model?: string;
  readonly escalate?: readonly AgentModel[];
  readonly checks: readonly string[];
  readonly maxIterations: number;
  readonly secrets: readonly string[];
  readonly review: boolean;
  // Absent means off.
  readonly failFirst?: boolean;
  readonly findings?: readonly ReviewFinding[];
  // A context limit is set: a pass past it hands off to a fresh agent.
  readonly handoff?: boolean;
  // What the run or attempt before this one left, for the first pass.
  readonly earlier?: Earlier;
  // The note sandwright continue gave, for the first pass only.
  readonly note?: RunNote;
  // The person's answer to a review that didn't converge, for the first pass instead of the note.
  readonly decision?: Decision;
  // Takes the pull requests that merged into main since the last pass, for the next prompt.
  readonly mainChanges?: () => Promise<readonly MainChange[]>;
  // The runs that change the same files as this one right now, read before each next pass.
  readonly overlaps?: () => Promise<readonly RunOverlap[]>;
}

// What one agent pass of the loop starts from: its prompt, what is left, and what the run holds so far.
export interface PassInput {
  readonly reason: PassReason;
  readonly prompt: string;
  readonly left: number;
  readonly handoffs: number;
  // How many passes have failed their checks so far: it picks the escalation step.
  readonly failed?: number;
  readonly commits: number;
  readonly usage: Usage | undefined;
  readonly reviews: readonly Review[];
  readonly proposal: string | null;
  // The review on the pull request the author answers, null when the review stayed in the sandbox.
  readonly posted: PostedReview | null;
  // The author's answers, carried over passes that end in a failed check or a handoff.
  readonly replies: readonly Reply[];
  readonly flaky?: readonly FlakyTest[];
  // The criteria only a person can check that an earlier pass listed.
  readonly needsYou?: readonly string[];
}
