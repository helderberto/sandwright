import { explainError, type CauseStep } from '#/shared';

import type { RunTab } from '#/run-view';
import type { RunRecord } from './types';

export type QuickAction = CauseStep | 'discard';

export interface QuickActions {
  // The one-click button, or null when the run allows none of the steps.
  readonly primary: CauseStep | null;
  readonly more: readonly QuickAction[];
}

export const QUICK_LABELS: Readonly<Record<QuickAction, string>> = {
  continue: 'Continue',
  retry: 'Retry',
  resolve: 'Resolve',
  discard: 'Discard',
};

const STEPS: readonly CauseStep[] = ['continue', 'retry', 'resolve'];

// What the error explanation says to do. Without an error, a failure retries and the rest continue.
// A blocked run's error is its question: answering it continues the run.
export const recommendedStep = (run: RunRecord): CauseStep => {
  if (run.status === 'blocked') {
    return 'continue';
  }
  if (run.error !== null) {
    return explainError({ error: run.error }).step;
  }
  return run.status === 'failed' ? 'retry' : 'continue';
};

// A run leaves Needs attention as soon as its one-click action starts.
export const shownOnTab = ({
  tab,
  runs,
  hidden,
}: {
  readonly tab: RunTab;
  readonly runs: readonly RunRecord[];
  readonly hidden: ReadonlySet<string>;
}): readonly RunRecord[] =>
  tab === 'attention' ? runs.filter((run) => !hidden.has(run.id)) : runs;

export const quickActions = (run: RunRecord): QuickActions => {
  const allowed = (action: QuickAction) => run.allowedActions.includes(action);
  const step = recommendedStep(run);
  const primary = [step, ...STEPS].find(allowed) ?? null;
  const more = [...STEPS, 'discard' as const].filter(
    (action) => action !== primary && allowed(action),
  );
  return { primary, more };
};
