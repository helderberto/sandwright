import type { RunReport } from '#/summary';

// Done, and published and merged where that was asked for.
export const succeeded = ({ outcome, pr, merge }: RunReport) =>
  !(outcome instanceof Error) &&
  outcome.completed &&
  !(pr instanceof Error) &&
  !(merge instanceof Error);

// Why a run didn't land, in one line.
export const reportReason = ({ outcome, pr, merge }: RunReport) => {
  if (outcome instanceof Error) {
    return outcome.message;
  }
  if (!outcome.completed) {
    return outcome.failedCheck === undefined
      ? 'ended without completing'
      : `checks still failing: ${outcome.failedCheck}`;
  }
  if (pr instanceof Error) {
    return pr.message;
  }
  return merge instanceof Error ? merge.message : 'did not land';
};
