import type { ToastInput } from './run-actions';
import type { RunAction } from './types';

export interface ActivitySpec<R> {
  // What the work holds: while any is in flight, the same work can't start again.
  readonly keys: readonly string[];
  // The loading toast, shown when the work takes a while.
  readonly text: string;
  readonly task: () => Promise<R>;
  // The toasts that replace the loading one.
  readonly toasts: (result: R) => readonly ToastInput[];
}

export interface Activity {
  // The task's result, or null when the same work is already in flight.
  readonly run: <R>(spec: ActivitySpec<R>) => Promise<R | null>;
}

export const actionKey = ({ action, id }: { readonly action: RunAction; readonly id: string }) =>
  `${action}:${id}`;

const PRESENT_LABELS: Readonly<Partial<Record<RunAction, string>>> = {
  stop: 'Stopping',
  stopBatch: 'Stopping batch',
  retry: 'Retrying',
  continue: 'Continuing',
  discard: 'Discarding',
  resolve: 'Resolving',
  approve: 'Approving',
  ready: 'Marking ready',
  close: 'Closing',
};

export const present = (action: RunAction) => PRESENT_LABELS[action] ?? 'Working';
