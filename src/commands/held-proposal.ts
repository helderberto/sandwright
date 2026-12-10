import type { RunReport } from '#/summary';

// A person applies the proposal to the branch, the same way as a branch that changes .github/.
export const heldProposal = <R extends Pick<RunReport, 'job'>>(report: R) => {
  const brief = report.job.issue === null;
  const error = new Error(
    `it proposes a change to a guarded path: apply the proposal to the branch, then ${brief ? 'merge' : 'push'} it yourself`,
  );
  return brief ? { ...report, merge: error } : { ...report, pr: error };
};
