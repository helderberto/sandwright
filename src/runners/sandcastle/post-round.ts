import type {
  FailFirstResult,
  Outcome,
  PostedReview,
  PostReview,
  Review,
  ReviewPost,
} from '#/shared';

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

// How a run ends once its review is over: approved, or out of rounds, for you to approve.
export const reviewEnd = ({
  total,
  end,
}: {
  total: Pick<Outcome, 'commits'>;
  end: {
    approved: boolean;
    rounds: readonly Review[];
    proposal: string | null;
    posted: PostedReview | null;
  };
}): Outcome => ({
  ...total,
  completed: end.approved,
  reviews: end.rounds,
  ...(end.approved ? {} : { reviewNotPassed: true }),
  ...(end.approved && end.proposal !== null ? { proposal: end.proposal } : {}),
  ...pullOf(end.posted),
});
