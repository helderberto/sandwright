import { PLAN_WAIT } from '#/shared';
import { BLOCKED_SIGNAL, COMPLETE_SIGNAL, parseBlocked } from './parse-blocked.ts';
import { parsePlan, PLAN_SIGNAL } from './parse-plan.ts';
import { parseReplies } from './parse-replies.ts';
import { parseNeedsYou } from './parse-needs-you.ts';
import { parseProposal } from './parse-proposal.ts';
import { lastContextSize, sumUsage } from './sum-usage.ts';
import type { Pass } from './types.ts';

type Iteration = Parameters<typeof sumUsage>[0][number] &
  Parameters<typeof lastContextSize>[0][number] & { readonly sessionId?: string };

interface PassResult {
  readonly iterations: readonly Iteration[];
  readonly commits: readonly unknown[];
  readonly completionSignal?: string;
  readonly stdout: string;
}

const lastSession = (iterations: readonly Iteration[]) =>
  iterations.findLast(({ sessionId }) => sessionId !== undefined)?.sessionId;

// What an agent run tells the loop about the pass.
export const passFrom = (result: PassResult): Pass => {
  const replies = parseReplies(result.stdout);
  return {
    ...passOf(result),
    ...(replies.length === 0 ? {} : { replies }),
  };
};

const blockedOf = (result: PassResult): string | null => {
  if (result.completionSignal === PLAN_SIGNAL) {
    return `${PLAN_WAIT}${parsePlan(result.stdout)}`;
  }
  return result.completionSignal === BLOCKED_SIGNAL ? parseBlocked(result.stdout) : null;
};

const passOf = (result: PassResult): Pass => {
  const sessionId = lastSession(result.iterations);
  return {
    iterations: result.iterations.length,
    commits: result.commits.length,
    completed: result.completionSignal === COMPLETE_SIGNAL,
    usage: sumUsage(result.iterations),
    proposal: parseProposal(result.stdout),
    blocked: blockedOf(result),
    needsYou: parseNeedsYou(result.stdout),
    contextSize: lastContextSize(result.iterations),
    ...(sessionId === undefined ? {} : { sessionId }),
  };
};
