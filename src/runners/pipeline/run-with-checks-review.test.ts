import {
  isDisagreement,
  type PassStart,
  type Review,
  type TrackPass,
  type TrackReview,
} from '#/shared';
import { MALFORMED_REVIEW } from './parse-review.ts';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const APPROVE: Review = { verdict: 'approve', findings: [] };
const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 12, problem: 'Off by one in the loop' }],
};

const said = (review: Review) => `Done.\n<review>${JSON.stringify(review)}</review>`;

const done = { iterations: 1, commits: 1, completed: true };
const ok = { exitCode: 0, output: 'ok' };

const run = { task: TASK, checks: ['npm test'], maxIterations: 10, secrets: [], review: true };

describe('runWithChecks, with a reviewer', () => {
  it('finishes once the reviewer approves', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok], reviews: [said(APPROVE)] });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toEqual({ commits: 1, completed: true, reviews: [APPROVE] });
  });

  it('hands the reviewer the latest proposal, and keeps it when the reviewer approves', async () => {
    const proposal = 'Set `timeout-minutes: 30` in `.github/workflows/ci.yml`.';
    const session = scriptedSession({
      passes: [{ ...done, proposal }, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said(APPROVE)],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(session.review.mock.calls).toEqual([[proposal], [proposal]]);
    expect(outcome).toEqual({ commits: 2, completed: true, reviews: [CHANGES, APPROVE], proposal });
  });

  it('keeps no proposal when the reviewer never approves', async () => {
    const session = scriptedSession({
      passes: [{ ...done, proposal: 'Edit CI' }, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said(CHANGES)],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome.proposal).toBeUndefined();
  });

  it('reviews only after the checks pass', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [{ exitCode: 1, output: 'FAIL' }, ok],
      reviews: [said(APPROVE)],
    });

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(session.review).toHaveBeenCalledTimes(1);
    expect(session.exec).toHaveBeenCalledTimes(2);
  });

  it('starts another pass with the findings in its prompt, then checks and reviews again', async () => {
    const tracked = vi.fn<(pass: PassStart) => void>();
    const recording: TrackPass = async (pass, work) => {
      tracked(pass);
      return work();
    };
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      reviews: [said(CHANGES), said(APPROVE)],
    });

    const outcome = await runWithChecks({
      session,
      run,
      trackPass: recording,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toEqual({ commits: 2, completed: true, reviews: [CHANGES, APPROVE] });
    expect(tracked.mock.calls.map(([pass]) => pass.reason)).toEqual(['first', 'review-changes']);
    const prompt = session.run.mock.calls[1]?.[0].prompt ?? '';
    expect(prompt).toContain('`src/a.ts:12`: Off by one in the loop');
    expect(session.exec).toHaveBeenCalledTimes(2);
  });

  it("starts with a continued run's findings, so its first pass fixes them", async () => {
    const tracked = vi.fn<(pass: PassStart) => void>();
    const recording: TrackPass = async (pass, work) => {
      tracked(pass);
      return work();
    };
    const session = scriptedSession({ passes: [done], checks: [ok], reviews: [said(APPROVE)] });

    await runWithChecks({
      session,
      run: { ...run, findings: CHANGES.findings },
      trackPass: recording,
      trackReview,
      trackPassEnd,
    });

    expect(tracked.mock.calls.map(([pass]) => pass.reason)).toEqual(['review-changes']);
    const prompt = session.run.mock.calls[0]?.[0].prompt ?? '';
    expect(prompt).toContain('`src/a.ts:12`: Off by one in the loop');
  });

  it("runs no third round: the run asks one question, with each side's position", async () => {
    const replies = [{ finding: 1, fixed: false, text: 'The loop is inclusive on purpose' }];
    const session = scriptedSession({
      passes: [done, { ...done, replies }, done],
      checks: [ok, ok, ok],
      reviews: [said(CHANGES), said(CHANGES), said(APPROVE)],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome).toMatchObject({ commits: 2, completed: false, reviews: [CHANGES, CHANGES] });
    expect(outcome).not.toHaveProperty('reviewNotPassed');
    const question = outcome.blocked ?? '';
    expect(isDisagreement(question)).toBe(true);
    expect(question).toContain('`src/a.ts:12`: Off by one in the loop');
    expect(question).toContain(
      '`src/a.ts:12`: Off by one in the loop: The loop is inclusive on purpose',
    );
    expect(session.review).toHaveBeenCalledTimes(2);
    expect(session.run).toHaveBeenCalledTimes(2);
  });

  it('asks the question when the passes run out first', async () => {
    const session = scriptedSession({
      passes: [{ ...done, iterations: 3 }],
      checks: [ok],
      reviews: [said(CHANGES)],
    });

    const outcome = await runWithChecks({
      session,
      run: { ...run, maxIterations: 3 },
      trackPass,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toMatchObject({ commits: 1, completed: false, reviews: [CHANGES] });
    expect(isDisagreement(outcome.blocked ?? null)).toBe(true);
    expect(outcome.blocked).toContain('did not reply');
  });

  it('counts malformed reviewer output as changes, with a finding that says so', async () => {
    const session = scriptedSession({
      passes: [done, done],
      checks: [ok, ok],
      reviews: ['Looks fine to me!', said(APPROVE)],
    });

    const outcome = await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd });

    expect(outcome.reviews).toEqual([MALFORMED_REVIEW, APPROVE]);
    expect(session.run.mock.calls[1]?.[0].prompt).toContain("The reviewer's output was not");
  });

  it('tracks each round around the reviewer', async () => {
    const order = vi.fn<(step: string) => void>();
    const recording: TrackReview = async (work) => {
      order('review starts');
      const review = await work();
      order(`review: ${review.verdict}`);
      return review;
    };
    const session = scriptedSession({ passes: [done], checks: [ok], reviews: [said(APPROVE)] });

    await runWithChecks({ session, run, trackPass, trackReview: recording, trackPassEnd });

    expect(order.mock.calls.flat()).toEqual(['review starts', 'review: approve']);
  });

  it('never reviews with the review off', async () => {
    const session = scriptedSession({ passes: [done], checks: [ok] });

    const outcome = await runWithChecks({
      session,
      run: { ...run, review: false },
      trackPass,
      trackReview,
      trackPassEnd,
    });

    expect(outcome).toEqual({ commits: 1, completed: true });
    expect(session.review).not.toHaveBeenCalled();
  });
});
