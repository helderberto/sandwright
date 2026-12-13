import { dispatchAction, type ActionDeps, type ActionResult } from '#/actions';
import type { ActionRequest } from './types.ts';

// The same action code as the CLI. The view asked to confirm a discard before it got here.
export const performAction = (
  { action, runId, note }: ActionRequest,
  deps: ActionDeps,
): Promise<ActionResult<object>> =>
  dispatchAction({ action, id: runId, body: { note, confirm: true } }, deps);
