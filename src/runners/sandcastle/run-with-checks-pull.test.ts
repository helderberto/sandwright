import type { PassStart, PostedReview, PostReview, Review, TrackPass } from '#/shared';
import { runWithChecks } from './run-with-checks.ts';
import { scriptedSession, TASK, trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const APPROVE: Review = { verdict: 'approve', findings: [] };
const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 12, problem: 'Off by one in the loop' }],
};
const POSTED: PostedReview = {
  pull: { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'sandwright/9-a' },
  comments: [101],
};

const said = (review: Review) => `Done.\n<review>${JSON.stringify(review)}</review>`;
const done = { iterations: 1, commits: 1, completed: true };
const ok = { exitCode: 0, output: 'ok' };
const run = { task: TASK, checks: ['npm test'], maxIterations: 10, secrets: [], review: true };

describe('runWithChecks, reviewing on the pull request', () => {
  it('posts the approval, after the note is dropped, and hands the pull request on', async () => {
    const order: string[] = [];
    const session = scriptedSession({ passes: [done], checks: [ok], reviews: [said(APPROVE)] });
    session.dropNote.mockImplementation(async () => {
      order.push('dropNote');
    });
    const postReview = vi.fn<PostReview>(async () => {
      order.push('postReview');
      return POSTED;
    });

    const outcome = await runWithChecks({
      session,
      run,
      trackPass,
      trackReview,
      trackPassEnd,
      postReview,
    });

    expect(order).toEqual(['dropNote', 'postReview']);
    expect(postReview).toHaveBeenCalledWith({ review: APPROVE, replies: [], previous: null });
    expect(outcome).toEqual({ commits: 1, completed: true, reviews: [APPROVE], pull: POSTED.pull });
  });

  it('asks the author to answer each comment, then posts its replies with the next review', async () => {
    const prompts: string[] = [];
    const recording: TrackPass = async (pass: PassStart, work) => {
      prompts.push(pass.prompt);
      return work();
    };
    const replies = [{ finding: 1, fixed: true, text: '' }];
    const session = scriptedSession({
      passes: [done, { ...done, replies }],
      checks: [ok, ok],
      reviews: [said(CHANGES), said(APPROVE)],
    });
    const postReview = vi.fn<PostReview>(async () => POSTED);

    await runWithChecks({
      session,
      run,
      trackPass: recording,
      trackReview,
      trackPassEnd,
      postReview,
    });

    expect(prompts[1]).toContain('<replies>');
    expect(postReview).toHaveBeenLastCalledWith({
      review: APPROVE,
      replies,
      previous: POSTED,
    });
  });

  it('keeps the in-sandbox review when nothing was posted', async () => {
    const prompts: string[] = [];
    const recording: TrackPass = async (pass: PassStart, work) => {
      prompts.push(pass.prompt);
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
      postReview: async () => null,
    });

    expect(prompts[1]).not.toContain('<replies>');
    expect(outcome).toEqual({ commits: 2, completed: true, reviews: [CHANGES, APPROVE] });
  });

  it('posts nothing for a run that proposes a change to a guarded path', async () => {
    const session = scriptedSession({
      passes: [{ ...done, proposal: 'Edit CI' }],
      checks: [ok],
      reviews: [said(APPROVE)],
    });
    const postReview = vi.fn<PostReview>(async () => POSTED);

    await runWithChecks({ session, run, trackPass, trackReview, trackPassEnd, postReview });

    expect(postReview).not.toHaveBeenCalled();
  });
});
