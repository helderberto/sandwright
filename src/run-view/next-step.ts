import { explainError, isHeld, isPlanWait, recommendedStep, shortRunId } from '#/shared';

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

// The action is the one recommendedStep names, so the CLI, MCP and dashboard agree. The status
// table only words the hint.
const planOf = (run: RunRecord) => {
  const action = recommendedStep(run);
  const plan = PLANS[run.status];
  if (plan === undefined || action === 'resolve' || plan.action === action) {
    return plan;
  }
  const cause = run.error === null ? null : explainError({ error: run.error });
  return { hint: cause?.action ?? plan.hint, action };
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
  if (isPlanWait(run)) {
    return { hint: 'plan: approve it on its issue', commands: discardCommand(run) };
  }
  const conflict = conflictStep(run);
  if (conflict !== null) {
    return conflict;
  }
  if (PLANS[run.status] !== undefined && recommendedStep(run) === 'resolve') {
    return {
      hint: 'review: read the branch, then push it yourself',
      commands: discardCommand(run),
    };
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
