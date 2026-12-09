import type { FailFirstResult, PostedReview, PostReview, ReviewPost } from '#/shared';

// Posts the round's review on the pull request. A run that proposes a change to a guarded path
// keeps its in-sandbox review: the host can't push it.
export const postRound = async ({
  postReview,
  post,
  proposal,
}: {
  postReview: PostReview | undefined;
  post: Omit<ReviewPost, 'failFirst'> & { failFirst: FailFirstResult | null };
  proposal: string | null;
}): Promise<PostedReview | null> => {
  if (postReview === undefined || proposal !== null) {
    return null;
  }
  const { failFirst, ...rest } = post;
  return postReview({ ...rest, ...(failFirst === null ? {} : { failFirst }) });
};

export const pullOf = (posted: PostedReview | null) =>
  posted === null ? {} : { pull: posted.pull };
