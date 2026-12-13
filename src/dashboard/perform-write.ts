import {
  approveRun,
  closeRun,
  continueRun,
  discardRun,
  failRun,
  readyRun,
  resolveRun,
  retryRun,
  stopBatch,
  stopRun,
  unresolveRun,
  type ActionDeps,
} from '#/actions';
import type { WriteAction } from './route.ts';

// The keys every action's body may hold. Each action's schema already refused the others.
export interface WriteBody {
  readonly reason?: string | null;
  readonly iterations?: number;
  readonly note?: string;
  readonly confirm?: boolean;
}

export interface WriteRequest {
  readonly action: WriteAction;
  readonly id: string;
  readonly body: WriteBody;
}

// The same action code as the CLI. Refusals come back as values.
export const performWrite = ({ action, id, body }: WriteRequest, deps: ActionDeps) => {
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
