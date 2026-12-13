import { approveRun } from './approve-run.ts';
import { closeRun, readyRun } from './change-pull-run.ts';
import { continueRun } from './continue-run.ts';
import { discardRun } from './discard-run.ts';
import { failRun } from './fail-run.ts';
import { resolveRun, unresolveRun } from './resolve-run.ts';
import { retryRun } from './retry-run.ts';
import { stopBatch } from './stop-batch.ts';
import { stopRun } from './stop-run.ts';
import type { ActionDeps, ActionName } from './types.ts';

// The keys every action's body may hold. Each action's schema already refused the others.
export interface ActionBody {
  readonly reason?: string | null;
  readonly iterations?: number;
  readonly note?: string;
  readonly confirm?: boolean;
}

export interface DispatchRequest {
  readonly action: ActionName | 'fail';
  readonly id: string;
  readonly body: ActionBody;
}

// The same action code as the CLI. Refusals come back as values.
export const dispatchAction = ({ action, id, body }: DispatchRequest, deps: ActionDeps) => {
  switch (action) {
    case 'stop':
      return stopRun({ runId: id }, deps);
    case 'stopBatch':
      return stopBatch({ batchId: id }, deps);
    case 'retry':
      return retryRun({ runId: id }, deps);
    case 'continue':
      return continueRun({ runId: id, iterations: body.iterations, note: body.note }, deps);
    case 'discard':
      return discardRun({ runId: id, confirm: body.confirm ?? false }, deps);
    case 'resolve':
      return resolveRun({ runId: id, reason: body.reason ?? null }, deps);
    case 'unresolve':
      return unresolveRun({ runId: id }, deps);
    case 'fail':
      return failRun({ runId: id, note: body.note ?? '' }, deps);
    case 'approve':
      return approveRun({ runId: id }, deps);
    case 'ready':
      return readyRun({ runId: id }, deps);
    case 'close':
      return closeRun({ runId: id }, deps);
  }
};
