import {
  PASS_END,
  PASS_REASON,
  REVIEW_VERDICT,
  type Outcome,
  type PostReview,
  type Review,
  type PassEndReason,
  type TrackPass,
  type TrackPassEnd,
  type TrackReview,
} from '#/shared';
import { failedCheckLines, failureOutput, type Failure } from './checks-prompt.ts';
import { firstPrompt } from './first-prompt.ts';
import { flakyOf, withFlaky } from './flaky-found.ts';
import { carryOnPrompt, contextLines, HANDOFF_CAP, withNoteAsk } from './handoff-prompt.ts';
import { REVIEW_ROUNDS } from './constants.ts';
import { failFirstResult, findFailure, notFailingFirst } from './find-failure.ts';
import { stopIfMainRed, stopIfBlockedOnMainRed } from './main-red.ts';
import { needsYouOf, passFacts, stoppedPass } from './pass-facts.ts';
import { parseReview } from './parse-review.ts';
import { stepOf } from './step-of.ts';
import { withPersonNote } from './person-note.ts';
import { promptNotes } from './prompt-notes.ts';
import { findingsLines } from './review-prompt.ts';
import { postRound, reviewEnd } from './post-round.ts';
import { addUsage } from './sum-usage.ts';
import type { CheckSession, ChecksRun, PassInput } from './types.ts';

export const runWithChecks = ({
  session,
  run,
  trackPass,
  trackPassEnd,
  trackReview,
  postReview,
}: {
  session: CheckSession;
  trackPass: TrackPass;
  trackPassEnd: TrackPassEnd;
  trackReview: TrackReview;
  // Posts each review on the run's pull request. Absent, or null from it: the review stays in the sandbox.
  postReview?: PostReview;
  run: ChecksRun;
}): Promise<Outcome> => {
  const reviewed = (reviews: readonly Review[]) => (run.review ? { reviews } : {});
  const pass = async ({
    reason,
    prompt: unasked,
    left,
    handoffs,
    failed = 0,
    commits,
    usage,
    reviews,
    proposal,
    posted,
    replies,
    flaky: seen = [],
    needsYou: earlier = [],
  }: PassInput): Promise<Outcome> => {
    const prompt = withNoteAsk({ prompt: unasked, limit: run.handoff === true });
    const chosen = stepOf({ run, failed });
    const result = await trackPass({ reason, prompt, ...chosen }, () =>
      session.run({ prompt, maxIterations: left, ...chosen }),
    );
    const state = await session.handoff();
    const asked = await promptNotes(run);
    const carryOn = ({ note, from }: { note: string; from: readonly string[] }) =>
      carryOnPrompt({ task: run.task, checks: run.checks, note, from: [...from, ...asked] });
    const end = ({ ended, failure = null }: { ended: PassEndReason; failure?: Failure | null }) =>
      trackPassEnd({
        ended,
        ...passFacts(result),
        handoff: {
          note: state.note,
          failedCheck:
            failure === null ? null : { command: failure.command, output: failureOutput(failure) },
        },
      });
    const counted = {
      commits: commits + result.commits,
      usage: addUsage(usage, result.usage),
      ...reviewed(reviews),
      ...flakyOf(seen),
      ...needsYouOf({ found: result.needsYou, earlier }),
    };
    const latest = result.proposal ?? proposal;
    const answers = result.replies ?? replies;
    const remaining = left - result.iterations;
    const stop = stoppedPass(result);
    if (stop !== null) {
      await end({ ended: stop.ended });
      if (stop.outcome.blocked !== undefined) {
        await stopIfBlockedOnMainRed({ session, run });
      }
      return { ...counted, completed: false, ...stop.outcome };
    }
    if (result.handoff === true) {
      await end({ ended: PASS_END.handoff });
      if (handoffs >= HANDOFF_CAP || remaining < 1) {
        return { ...counted, completed: false };
      }
      return pass({
        reason: PASS_REASON.handoff,
        prompt: carryOn({ note: state.note, from: contextLines(state) }),
        left: remaining,
        handoffs: handoffs + 1,
        failed,
        ...counted,
        reviews,
        proposal: latest,
        posted,
        replies: answers,
      });
    }
    if (!result.completed) {
      await end({ ended: PASS_END.outOfPasses });
      return { ...counted, completed: false };
    }
    const { checkFailure, tests, flaky } = await session.turn(() => findFailure({ session, run }));
    const tested = failFirstResult(tests);
    const carried = { ...counted, ...flakyOf(withFlaky({ seen, found: flaky })) };
    const total = { ...carried, ...(tested === null ? {} : { failFirst: tested }) };
    const failure = checkFailure ?? notFailingFirst({ tests, result: tested });
    await end({ ended: failure === null ? PASS_END.done : PASS_END.checkFailed, failure });
    await stopIfMainRed({ session, failure });
    if (failure !== null) {
      if (remaining < 1) {
        return { ...total, completed: false, failedCheck: failure.command };
      }
      return pass({
        reason: PASS_REASON.checkFailed,
        prompt: carryOn({ note: state.note, from: failedCheckLines(failure) }),
        left: remaining,
        handoffs,
        failed: failed + 1,
        ...carried,
        reviews,
        proposal: latest,
        posted,
        replies: answers,
      });
    }
    if (!run.review) {
      await session.dropNote();
      return { ...total, completed: true };
    }
    const review = await trackReview(async () => parseReview(await session.review(latest)));
    const rounds = [...reviews, review];
    const approved = review.verdict === REVIEW_VERDICT.approve;
    const last = approved || rounds.length >= REVIEW_ROUNDS || remaining < 1;
    if (last) {
      // A continue reads the note from the run's record.
      await session.dropNote();
    }
    const nowPosted = await postRound({
      postReview,
      post: { review, replies: answers, previous: posted, failFirst: tested },
      proposal: latest,
    });
    if (last) {
      return reviewEnd({
        total,
        end: { approved, rounds, replies: answers, proposal: latest, posted: nowPosted ?? posted },
      });
    }
    return pass({
      reason: PASS_REASON.reviewChanges,
      prompt: carryOn({
        note: state.note,
        from: findingsLines(review.findings, nowPosted !== null),
      }),
      left: remaining,
      handoffs,
      failed,
      ...carried,
      reviews: rounds,
      proposal: latest,
      posted: nowPosted,
      replies: [],
    });
  };
  const task = withPersonNote({ task: run.task, note: run.note, decision: run.decision });
  return pass({
    reason: run.findings?.length ? PASS_REASON.reviewChanges : PASS_REASON.first,
    prompt: firstPrompt({ run, task }),
    left: run.maxIterations,
    handoffs: 0,
    commits: 0,
    usage: undefined,
    reviews: [],
    proposal: null,
    posted: null,
    replies: [],
  });
};
