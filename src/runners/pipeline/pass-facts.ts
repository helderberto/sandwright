import type { Pass } from './types.ts';

// The criteria only a person can check: the pass's own list, else the ones an earlier pass found.
export const needsYouOf = ({
  found,
  earlier,
}: {
  found: readonly string[] | undefined;
  earlier: readonly string[];
}) => {
  const listed = found?.length ? found : earlier;
  return listed.length === 0 ? {} : { needsYou: listed };
};

// What a pass's end records of the agent's pass: its context, cost and session, when it reported them.
export const passFacts = (result: Pick<Pass, 'contextSize' | 'costUsd' | 'sessionId'>) => ({
  contextSize: result.contextSize ?? null,
  ...(result.costUsd === undefined ? {} : { costUsd: result.costUsd }),
  ...(result.sessionId === undefined ? {} : { sessionId: result.sessionId }),
});
