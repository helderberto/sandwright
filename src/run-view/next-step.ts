import { explainError, isHeld, shortRunId } from '#/shared';

import { attentionLabel } from './attention-label.ts';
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

// A failure whose cause keeps the branch's work continues it, rather than starting over.
const planOf = (run: RunRecord) => {
  const cause =
    run.status === 'failed' && run.error !== null ? explainError({ error: run.error }) : null;
  return cause?.step === 'continue'
    ? { hint: cause.action, action: 'continue' as const }
    : PLANS[run.status];
};

const discardCommand = (run: RunRecord): readonly string[] =>
  run.allowedActions.includes('discard') ? [`sandwright discard ${shortRunId(run.id)}`] : [];

const conflictStep = (run: RunRecord): NextStep | null => {
  const number = /\/pull\/(\d+)/.exec(run.prUrl ?? '')?.[1];
  return attentionLabel(run) === 'PR open: conflicts' && number !== undefined
    ? {
        hint: 'PR open: conflicts, bring it up to date',
        commands: [`sandwright run --pr ${number}`, ...discardCommand(run)],
      }
    : null;
};

// What to run next for a run that needs attention, limited to what it allows.
export const nextStep = (run: RunRecord): NextStep | null => {
  if (isHeld(run)) {
    return { hint: 'held: read the branch, then push it yourself', commands: discardCommand(run) };
  }
  const conflict = conflictStep(run);
  if (conflict !== null) {
    return conflict;
  }
  const plan = planOf(run);
  if (plan === undefined) {
    return null;
  }
  const commands = [plan.action, 'discard' as const]
    .filter((action) => run.allowedActions.includes(action))
    .map((action) => `sandwright ${action} ${shortRunId(run.id)}`);
  return commands.length === 0 ? null : { hint: plan.hint, commands };
};
