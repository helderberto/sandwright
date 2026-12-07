import {
  PASS_REASON,
  REVIEW_VERDICT,
  type Outcome,
  type PassReason,
  type Review,
  type ReviewFinding,
  type TrackPass,
  type TrackReview,
  type Usage,
} from '#/shared';
import { failedChecksPrompt, checksPrompt } from './checks-prompt.ts';
import { commandFailed, failFirstResult, notFailingFirst, secretFound } from './find-failure.ts';
import { parseReview } from './parse-review.ts';
import { reviewChangesPrompt } from './review-prompt.ts';
import { addUsage } from './sum-usage.ts';
import type { CheckSession } from './types.ts';

// Review rounds before a run that still has findings goes to you.
export const REVIEW_ROUNDS = 2;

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
