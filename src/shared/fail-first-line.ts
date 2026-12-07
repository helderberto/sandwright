import type { FailFirstResult } from './fail-first-types.ts';

export const FAIL_FIRST_LABEL = 'New tests fail without the change';

// Whether a new test failed on the default branch, and how many did.
export const failFirstAnswer = ({ failed, total }: FailFirstResult) =>
  `${failed > 0 ? 'yes' : 'no'} (${failed} of ${total} failed on the default branch)`;

// How a run's fail-first step reads in the summary and the pull request.
export const failFirstLine = (result: FailFirstResult) =>
  `${FAIL_FIRST_LABEL}: ${failFirstAnswer(result)}`;
