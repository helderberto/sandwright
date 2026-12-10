import { disagreementQuestion, type PostedReview, type PostReview, type Review } from '#/shared';
import { postRound, pullOf, reviewEnd } from './post-round.ts';

const REVIEW = { verdict: 'approve', findings: [] } as const;
const POSTED: PostedReview = {
  pull: { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'b' },
  comments: [],
};
const CHANGES: Review = {
  verdict: 'changes',
  findings: [{ file: 'src/a.ts', line: 1, problem: 'Wrong' }],
};
const post = { review: REVIEW, replies: [], previous: null, failFirst: null };

describe('postRound', () => {
  it('posts the review, with the fail-first result only when there is one', async () => {
    const postReview = vi.fn<PostReview>(async () => POSTED);

    expect(await postRound({ postReview, post, proposal: null })).toBe(POSTED);
    expect(postReview).toHaveBeenCalledWith({ review: REVIEW, replies: [], previous: null });
  });

  it('posts nothing without a host hook, or for a run with a proposal', async () => {
    const postReview = vi.fn<PostReview>(async () => POSTED);

    expect(await postRound({ postReview: undefined, post, proposal: null })).toBeNull();
    expect(await postRound({ postReview, post, proposal: 'Edit CI' })).toBeNull();
    expect(postReview).not.toHaveBeenCalled();
  });
});

describe('pullOf', () => {
  it('names the pull request a review was posted on', () => {
    expect(pullOf(POSTED)).toEqual({ pull: POSTED.pull });
    expect(pullOf(null)).toEqual({});
  });
});

describe('reviewEnd', () => {
  it('ends an approved run as completed, with its proposal and pull request', () => {
    const end = {
      approved: true,
      rounds: [REVIEW],
      replies: [],
      proposal: 'Edit CI',
      posted: POSTED,
    };

    expect(reviewEnd({ total: { commits: 2 }, end })).toEqual({
      commits: 2,
      completed: true,
      reviews: [REVIEW],
      proposal: 'Edit CI',
      pull: POSTED.pull,
    });
  });

  it('ends a run out of rounds as a question, dropping its proposal', () => {
    const rounds = [CHANGES, CHANGES];
    const end = { approved: false, rounds, replies: [], proposal: 'Edit CI', posted: null };

    expect(reviewEnd({ total: { commits: 2 }, end })).toEqual({
      commits: 2,
      completed: false,
      reviews: rounds,
      blocked: disagreementQuestion({
        findings: CHANGES.findings,
        replies: [],
        asked: CHANGES.findings,
      }),
    });
  });
});
