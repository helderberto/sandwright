import {
  PASS_END,
  PASS_REASON,
  REVIEW_VERDICT,
  type Outcome,
  type PassReason,
  type Review,
  type PassEndReason,
  type TrackPass,
  type TrackPassEnd,
  type TrackReview,
  type Usage,
} from '#/shared';
import { checksPrompt, failedCheckLines, failureOutput, type Failure } from './checks-prompt.ts';
import { earlierLines } from './earlier-lines.ts';
import { flakyOf, noCommands, withFlaky } from './flaky-found.ts';
import { carryOnPrompt, contextLines, HANDOFF_CAP, withNoteAsk } from './handoff-prompt.ts';
import { REVIEW_ROUNDS } from './constants.ts';
import { commandFailed, failFirstResult, notFailingFirst, secretFound } from './find-failure.ts';
import { parseReview } from './parse-review.ts';
import { withPersonNote } from './person-note.ts';
import { findingsLines } from './review-prompt.ts';
import { addUsage } from './sum-usage.ts';
import type { CheckSession, ChecksRun } from './types.ts';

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
  run: ChecksRun;
}): Promise<Outcome> => {
  const reviewed = (reviews: readonly Review[]) => (run.review ? { reviews } : {});
  const asked = (prompt: string) => withNoteAsk({ prompt, limit: run.handoff === true });
  const carryOn = ({
    note,
    from,
    task = run.task,
  }: {
    note: string;
    from: readonly string[];
    task?: string;
  }) => carryOnPrompt({ task, checks: run.checks, note, from });
  const pass = async ({
    reason,
    prompt: unasked,
    left,
    handoffs,
    commits,
    usage,
    reviews,
    proposal,
    flaky: seen = [],
  }: {
    reason: PassReason;
    prompt: string;
    left: number;
    handoffs: number;
    commits: number;
    usage: Usage | undefined;
    reviews: readonly Review[];
    proposal: string | null;
    flaky?: Outcome['flaky'];
  }): Promise<Outcome> => {
    const prompt = asked(unasked);
    const result = await trackPass({ reason, prompt }, () =>
      session.run({ prompt, maxIterations: left }),
    );
    const state = await session.handoff();
    const end = ({ ended, failure = null }: { ended: PassEndReason; failure?: Failure | null }) =>
      trackPassEnd({
        ended,
        contextSize: result.contextSize ?? null,
        ...(result.costUsd === undefined ? {} : { costUsd: result.costUsd }),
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
    };
    const latest = result.proposal ?? proposal;
    const remaining = left - result.iterations;
    if (typeof result.blocked === 'string') {
      await end({ ended: PASS_END.blocked });
      return { ...counted, completed: false, blocked: result.blocked };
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
        ...counted,
        reviews,
        proposal: latest,
      });
    }
    if (!result.completed) {
      await end({ ended: PASS_END.outOfPasses });
      return { ...counted, completed: false };
    }
    const { checkFailure, tests, flaky } = await session.turn(async () => {
      const secret = await secretFound({ session, secrets: run.secrets });
      const commands =
        secret === null ? await commandFailed({ session, checks: run.checks }) : noCommands;
      const found = secret ?? commands.failure;
      return {
        checkFailure: found,
        tests: found === null && run.failFirst === true ? await session.failFirst() : [],
        flaky: commands.flaky,
      };
    });
    const tested = failFirstResult(tests);
    const carried = { ...counted, ...flakyOf(withFlaky({ seen, found: flaky })) };
    const total = { ...carried, ...(tested === null ? {} : { failFirst: tested }) };
    const failure = checkFailure ?? notFailingFirst({ tests, result: tested });
    await end({ ended: failure === null ? PASS_END.done : PASS_END.checkFailed, failure });
    if (failure !== null) {
      if (remaining < 1) {
        return { ...total, completed: false, failedCheck: failure.command };
      }
      return pass({
        reason: PASS_REASON.checkFailed,
        prompt: carryOn({ note: state.note, from: failedCheckLines(failure) }),
        left: remaining,
        handoffs,
        ...carried,
        reviews,
        proposal: latest,
      });
    }
    if (!run.review) {
      await session.dropNote();
      return { ...total, completed: true };
    }
    const review = await trackReview(async () => parseReview(await session.review(latest)));
    const rounds = [...reviews, review];
    if (review.verdict === REVIEW_VERDICT.approve) {
      await session.dropNote();
      return {
        ...total,
        completed: true,
        reviews: rounds,
        ...(latest === null ? {} : { proposal: latest }),
      };
    }
    if (rounds.length >= REVIEW_ROUNDS || remaining < 1) {
      // You can approve it over the reviewer and publish it. A continue reads the note from the run's record.
      await session.dropNote();
      return { ...total, completed: false, reviews: rounds, reviewNotPassed: true };
    }
    return pass({
      reason: PASS_REASON.reviewChanges,
      prompt: carryOn({ note: state.note, from: findingsLines(review.findings) }),
      left: remaining,
      handoffs,
      ...carried,
      reviews: rounds,
      proposal: latest,
    });
  };
  const findings = run.findings ?? [];
  const { earlier } = run;
  const task = withPersonNote({ task: run.task, note: run.note });
  const sections = [
    ...(earlier === undefined ? [] : [earlierLines(earlier)]),
    ...(findings.length === 0 ? [] : [findingsLines(findings)]),
  ];
  return pass({
    reason: findings.length === 0 ? PASS_REASON.first : PASS_REASON.reviewChanges,
    prompt:
      sections.length === 0
        ? checksPrompt({ task, checks: run.checks })
        : carryOn({
            task,
            note: earlier?.note ?? '',
            from: sections.flatMap((lines, index) => (index === 0 ? lines : ['', ...lines])),
          }),
    left: run.maxIterations,
    handoffs: 0,
    commits: 0,
    usage: undefined,
    reviews: [],
    proposal: null,
  });
};
