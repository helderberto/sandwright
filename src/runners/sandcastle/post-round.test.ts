import type { PostedReview, PostReview } from '#/shared';
import { postRound, pullOf } from './post-round.ts';

const REVIEW = { verdict: 'approve', findings: [] } as const;
const POSTED: PostedReview = {
  pull: { number: 9, url: 'https://github.com/me/app/pull/9', branch: 'b' },
  comments: [],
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
