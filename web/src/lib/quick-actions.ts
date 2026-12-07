import { explainError, type CauseStep } from '#/shared';

import type { RunRecord } from './types';

export type QuickAction = CauseStep | 'discard';

export interface QuickActions {
  // The one-click button, or null when the run allows none of the steps.
  readonly primary: CauseStep | null;
  readonly more: readonly QuickAction[];
}

const STEPS: readonly CauseStep[] = ['continue', 'retry', 'resolve'];

// What the error explanation says to do. Without an error, a failure retries and the rest continue.
export const recommendedStep = (run: RunRecord): CauseStep => {
  if (run.error !== null) {
    return explainError({ error: run.error }).step;
  }
  return run.status === 'failed' ? 'retry' : 'continue';
};

export const quickActions = (run: RunRecord): QuickActions => {
  const allowed = (action: QuickAction) => run.allowedActions.includes(action);
  const step = recommendedStep(run);
  const primary = [step, ...STEPS].find(allowed) ?? null;
  const more = [...STEPS, 'discard' as const].filter(
    (action) => action !== primary && allowed(action),
  );
  return { primary, more };
};
