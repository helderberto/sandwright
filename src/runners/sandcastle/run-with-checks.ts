import {
  findSecretInDiff,
  PASS_REASON,
  REVIEW_VERDICT,
  type Outcome,
  type PassReason,
  type Review,
  type ReviewFinding,
  type TrackPass,
  type TrackReview,
  type Usage,
  type FailFirstResult,
} from '#/shared';
import {
  failedChecksPrompt,
  checksPrompt,
  FAIL_FIRST_CHECK,
  SECRET_CHECK,
  type CheckFailure,
  type Failure,
} from './checks-prompt.ts';
import { parseReview } from './parse-review.ts';
import { reviewChangesPrompt } from './review-prompt.ts';
import { addUsage } from './sum-usage.ts';

// Review rounds before a run that still has findings goes to you.
export const REVIEW_ROUNDS = 2;

export interface Pass {
  readonly iterations: number;
  readonly commits: number;
  readonly completed: boolean;
  readonly usage?: Usage;
  // A change to a guarded path the agent proposed in its final message.
  readonly proposal?: string | null;
}

// The part of a sandbox the loop needs: an agent pass, and a command run in the same sandbox.
export interface CheckSession {
  readonly run: (input: { prompt: string; maxIterations: number }) => Promise<Pass>;
  readonly exec: (command: string) => Promise<{ exitCode: number; output: string }>;
  // The diff of what the agent committed on its branch.
  readonly diff: () => Promise<string>;
  // What a read-only reviewer printed about the branch.
  readonly review: (proposal: string | null) => Promise<string>;
  // The run's new and changed test files, each run on the default branch's code.
  readonly failFirst: () => Promise<readonly TestOnBase[]>;
}

export interface TestOnBase {
  readonly file: string;
  readonly failed: boolean;
}

const secretFound = async ({
  session,
  secrets,
}: {
  session: CheckSession;
  secrets: readonly string[];
}): Promise<Failure | null> => {
  const found = findSecretInDiff({ diff: await session.diff(), secrets });
  return found === null ? null : { command: SECRET_CHECK, ...found };
};

const commandFailed = ({ session, checks }: { session: CheckSession; checks: readonly string[] }) =>
  checks.reduce<Promise<CheckFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    const { exitCode, output } = await session.exec(command);
    return exitCode === 0 ? null : { command, exitCode, output };
  }, Promise.resolve(null));

const failFirstResult = (tests: readonly TestOnBase[]): FailFirstResult | null =>
  tests.length === 0
    ? null
    : { failed: tests.filter(({ failed }) => failed).length, total: tests.length };

const notFailingFirst = ({
  tests,
  result,
}: {
  tests: readonly TestOnBase[];
  result: FailFirstResult | null;
}): Failure | null =>
  result?.failed === 0
    ? { command: FAIL_FIRST_CHECK, passing: tests.map(({ file }) => file) }
    : null;

export const runWithChecks = ({
  session,
  run,
  trackPass,
  trackReview,
}: {
  session: CheckSession;
  trackPass: TrackPass;
  trackReview: TrackReview;
  run: {
    task: string;
    checks: readonly string[];
    maxIterations: number;
    secrets: readonly string[];
    review: boolean;
    // Absent means off.
    failFirst?: boolean;
    findings?: readonly ReviewFinding[];
  };
}): Promise<Outcome> => {
  const reviewed = (reviews: readonly Review[]) => (run.review ? { reviews } : {});
  const pass = async ({
    reason,
    prompt,
    left,
    commits,
    usage,
    reviews,
    proposal,
  }: {
    reason: PassReason;
    prompt: string;
    left: number;
    commits: number;
    usage: Usage | undefined;
    reviews: readonly Review[];
    proposal: string | null;
  }): Promise<Outcome> => {
    const result = await trackPass({ reason, prompt }, () =>
      session.run({ prompt, maxIterations: left }),
    );
    const counted = {
      commits: commits + result.commits,
      usage: addUsage(usage, result.usage),
      ...reviewed(reviews),
    };
    const latest = result.proposal ?? proposal;
    if (!result.completed) {
      return { ...counted, completed: false };
    }
    const checkFailure =
      (await secretFound({ session, secrets: run.secrets })) ??
      (await commandFailed({ session, checks: run.checks }));
    const tests = checkFailure === null && run.failFirst === true ? await session.failFirst() : [];
    const tested = failFirstResult(tests);
    const total = { ...counted, ...(tested === null ? {} : { failFirst: tested }) };
    const failure = checkFailure ?? notFailingFirst({ tests, result: tested });
    const remaining = left - result.iterations;
    if (failure !== null) {
      if (remaining < 1) {
        return { ...total, completed: false, failedCheck: failure.command };
      }
      return pass({
        reason: PASS_REASON.checkFailed,
        prompt: failedChecksPrompt({ task: run.task, checks: run.checks, failure }),
        left: remaining,
        ...counted,
        reviews,
        proposal: latest,
      });
    }
    if (!run.review) {
      return { ...total, completed: true };
    }
    const review = await trackReview(async () => parseReview(await session.review(latest)));
    const rounds = [...reviews, review];
    if (review.verdict === REVIEW_VERDICT.approve) {
      return {
        ...total,
        completed: true,
        reviews: rounds,
        ...(latest === null ? {} : { proposal: latest }),
      };
    }
    if (rounds.length >= REVIEW_ROUNDS || remaining < 1) {
      return { ...total, completed: false, reviews: rounds, reviewNotPassed: true };
    }
    return pass({
      reason: PASS_REASON.reviewChanges,
      prompt: reviewChangesPrompt({
        task: run.task,
        checks: run.checks,
        findings: review.findings,
      }),
      left: remaining,
      ...counted,
      reviews: rounds,
      proposal: latest,
    });
  };
  const findings = run.findings ?? [];
  return pass({
    ...(findings.length === 0
      ? { reason: PASS_REASON.first, prompt: checksPrompt({ task: run.task, checks: run.checks }) }
      : {
          reason: PASS_REASON.reviewChanges,
          prompt: reviewChangesPrompt({ task: run.task, checks: run.checks, findings }),
        }),
    left: run.maxIterations,
    commits: 0,
    usage: undefined,
    reviews: [],
    proposal: null,
  });
};
