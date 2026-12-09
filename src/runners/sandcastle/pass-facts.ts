import type { Pass } from './types.ts';

// What a pass's end records of the agent's pass: its context, cost and session, when it reported them.
export const passFacts = (result: Pick<Pass, 'contextSize' | 'costUsd' | 'sessionId'>) => ({
  contextSize: result.contextSize ?? null,
  ...(result.costUsd === undefined ? {} : { costUsd: result.costUsd }),
  ...(result.sessionId === undefined ? {} : { sessionId: result.sessionId }),
});
