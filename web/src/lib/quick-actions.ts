import { GREEN_DRAFT_REASON, recommendedStep, type CauseStep } from '#/shared';

import type { RunTab } from '#/run-view';
import type { RunRecord } from './types';

export { recommendedStep };

export type QuickAction = CauseStep | 'discard' | 'ready' | 'close';

export interface QuickActions {
  // The one-click button, or null when the run allows none of the steps.
  readonly primary: CauseStep | 'ready' | null;
  readonly more: readonly QuickAction[];
}

export const QUICK_LABELS: Readonly<Record<QuickAction, string>> = {
  continue: 'Continue',
  retry: 'Retry',
  resolve: 'Resolve',
  discard: 'Discard',
  ready: 'Ready',
  close: 'Close',
};

const STEPS: readonly CauseStep[] = ['continue', 'retry', 'resolve'];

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
  // A green draft waits for a person to mark it ready, or close it.
  const green = run.triage.needsYou?.reason === GREEN_DRAFT_REASON;
  const step = recommendedStep(run);
  const primary = [...(green ? (['ready'] as const) : []), step, ...STEPS].find(allowed) ?? null;
  const more = [...(green ? (['close'] as const) : []), ...STEPS, 'discard' as const].filter(
    (action) => action !== primary && allowed(action),
  );
  return { primary, more };
};
