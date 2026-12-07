import {
  PASS_END,
  PASS_REASON,
  REVIEW_VERDICT,
  type Outcome,
  type PassReason,
  type Review,
  type ReviewFinding,
  type PassEndReason,
  type TrackPass,
  type TrackPassEnd,
  type TrackReview,
  type Usage,
} from '#/shared';
import { failedChecksPrompt, checksPrompt } from './checks-prompt.ts';
import { HANDOFF_CAP, handoffPrompt, withNoteAsk } from './handoff-prompt.ts';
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
  trackPassEnd,
  trackReview,
}: {
  session: CheckSession;
  trackPass: TrackPass;
  trackPassEnd: TrackPassEnd;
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
    // A context limit is set: a pass past it hands off to a fresh agent.
    handoff?: boolean;
  };
}): Promise<Outcome> => {
  const reviewed = (reviews: readonly Review[]) => (run.review ? { reviews } : {});
  const asked = (prompt: string) => (run.handoff === true ? withNoteAsk(prompt) : prompt);
  const pass = async ({
    reason,
    prompt: unasked,
    left,
    handoffs,
    commits,
    usage,
    reviews,
    proposal,
  }: {
    reason: PassReason;
    prompt: string;
    left: number;
    handoffs: number;
    commits: number;
    usage: Usage | undefined;
    reviews: readonly Review[];
    proposal: string | null;
  }): Promise<Outcome> => {
    const prompt = asked(unasked);
    const result = await trackPass({ reason, prompt }, () =>
      session.run({ prompt, maxIterations: left }),
    );
    const end = (ended: PassEndReason) =>
      trackPassEnd({ ended, contextSize: result.contextSize ?? null });
    const counted = {
      commits: commits + result.commits,
      usage: addUsage(usage, result.usage),
      ...reviewed(reviews),
    };
    const latest = result.proposal ?? proposal;
    const remaining = left - result.iterations;
    if (result.handoff === true) {
      await end(PASS_END.handoff);
      if (handoffs >= HANDOFF_CAP || remaining < 1) {
        return { ...counted, completed: false };
      }
      return pass({
        reason: PASS_REASON.handoff,
        prompt: handoffPrompt({ ...run, state: await session.handoff() }),
        left: remaining,
        handoffs: handoffs + 1,
        ...counted,
        reviews,
        proposal: latest,
      });
    }
    if (!result.completed) {
      await end(PASS_END.outOfPasses);
      return { ...counted, completed: false };
    }
    const checkFailure =
      (await secretFound({ session, secrets: run.secrets })) ??
      (await commandFailed({ session, checks: run.checks }));
    const tests = checkFailure === null && run.failFirst === true ? await session.failFirst() : [];
    const tested = failFirstResult(tests);
    const total = { ...counted, ...(tested === null ? {} : { failFirst: tested }) };
    const failure = checkFailure ?? notFailingFirst({ tests, result: tested });
    await end(failure === null ? PASS_END.done : PASS_END.checkFailed);
    if (failure !== null) {
      if (remaining < 1) {
        return { ...total, completed: false, failedCheck: failure.command };
      }
      return pass({
        reason: PASS_REASON.checkFailed,
        prompt: failedChecksPrompt({ task: run.task, checks: run.checks, failure }),
        left: remaining,
        handoffs,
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
      handoffs,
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
    handoffs: 0,
    commits: 0,
    usage: undefined,
    reviews: [],
    proposal: null,
  });
};
