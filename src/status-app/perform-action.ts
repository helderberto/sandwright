import {
  type ActionDeps,
  type ActionResult,
  continueRun,
  discardRun,
  resolveRun,
  retryRun,
  stopRun,
} from '#/actions';
import type { ActionRequest } from './types.ts';

// The same action code as the CLI. The view asked to confirm a discard before it got here.
export const performAction = (
  { action, runId, note }: ActionRequest,
  deps: ActionDeps,
): Promise<ActionResult<object>> => {
  switch (action) {
    case 'continue':
      return continueRun({ runId, note }, deps);
    case 'retry':
      return retryRun({ runId }, deps);
    case 'resolve':
      return resolveRun({ runId, reason: null }, deps);
    case 'stop':
      return stopRun({ runId }, deps);
    case 'discard':
      return discardRun({ runId, confirm: true }, deps);
  }
};
