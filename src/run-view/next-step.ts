import { shortRunId } from '#/shared';

import type { RunAction, RunRecord, RunStatus } from './types.ts';

export interface NextStep {
  readonly hint: string;
  // The suggested command first, then discard.
  readonly commands: readonly string[];
}

const PLANS: Partial<Record<RunStatus, { readonly hint: string; readonly action: RunAction }>> = {
  failed: { hint: 'infra: fix the cause, then retry', action: 'retry' },
  incomplete: {
    hint: 'checks failed or out of passes: continue where it left off',
    action: 'continue',
  },
  blocked: { hint: 'blocked: give it what it asks for, then continue', action: 'continue' },
  stopped: { hint: 'stopped: continue where it left off', action: 'continue' },
  interrupted: { hint: 'interrupted: continue where it left off', action: 'continue' },
};

// What to run next for a run that needs attention, limited to what it allows.
export const nextStep = (run: RunRecord): NextStep | null => {
  const plan = PLANS[run.status];
  if (plan === undefined) {
    return null;
  }
  const commands = [plan.action, 'discard' as const]
    .filter((action) => run.allowedActions.includes(action))
    .map((action) => `sandwright ${action} ${shortRunId(run.id)}`);
  return commands.length === 0 ? null : { hint: plan.hint, commands };
};
