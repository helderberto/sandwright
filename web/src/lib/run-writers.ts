import { actionKey, present, type Activity } from './activity';
import { postAction, postEach, type ActionOutcome } from './post-action';
import { runLabel } from './run-label';
import type { ActOnRun, ActOnRuns, ResolveRuns, ToastInput } from './run-actions';

export const resolveRuns = ({
  ids,
  reason,
  token,
}: {
  readonly ids: readonly string[];
  readonly reason: string | null;
  readonly token: string;
}): Promise<readonly ActionOutcome[]> =>
  postEach({ requests: ids.map((id) => ({ action: 'resolve', id, body: { reason } })), token });

// One toast for what worked, and one per refusal, with its reason.
const outcomeToasts = ({
  results,
  done,
}: {
  readonly results: readonly ActionOutcome[];
  readonly done: string;
}): readonly ToastInput[] => {
  const worked = results.flatMap((result) => (result.ok ? [result.message] : []));
  const refusals = results.flatMap((result) => (result.ok ? [] : [result.reason]));
  const summary = worked.length > 1 ? [`${done} ${worked.length} runs.`] : worked;
  return [
    ...summary.map((text) => ({ kind: 'success' as const, text })),
    ...refusals.map((text) => ({ kind: 'error' as const, text })),
  ];
};

export const resolveToasts = (results: readonly ActionOutcome[]): readonly ToastInput[] =>
  outcomeToasts({ results, done: 'Resolved' });

const count = (ids: readonly string[]) => (ids.length === 1 ? '1 run' : `${ids.length} runs`);

// Resolves runs and shows how it went, or null when the page can't write.
export const createResolve = ({
  token,
  activity,
}: {
  readonly token: string | null;
  readonly activity: Activity;
}): ResolveRuns | null =>
  token === null
    ? null
    : async (ids, reason) => {
        await activity.run({
          keys: ids.map((id) => actionKey({ action: 'resolve', id })),
          text: `${present('resolve')} ${count(ids)}…`,
          task: () => resolveRuns({ ids, reason, token }),
          toasts: resolveToasts,
        });
      };

const isPreview = (outcome: ActionOutcome) => outcome.ok && outcome.applied === false;

const BUSY: ActionOutcome = { ok: false, reason: 'Already in progress.' };

// A discard preview shows no toast: the drawer lists what it would delete.
export const createAct = ({
  token,
  activity,
}: {
  readonly token: string | null;
  readonly activity: Activity;
}): ActOnRun | null =>
  token === null
    ? null
    : async (request) =>
        (await activity.run({
          keys: [actionKey(request)],
          text: `${present(request.action)} ${runLabel(request.id)}…`,
          task: () => postAction({ request, token }),
          toasts: (outcome) =>
            isPreview(outcome) ? [] : outcomeToasts({ results: [outcome], done: '' }),
        })) ?? BUSY;

const BULK = {
  continue: { done: 'Continued', body: {} },
  retry: { done: 'Retried', body: {} },
  // The count was confirmed before: each discard goes through without a preview.
  discard: { done: 'Discarded', body: { confirm: true } },
} as const;

export const createBulk = ({
  token,
  activity,
}: {
  readonly token: string | null;
  readonly activity: Activity;
}): ActOnRuns | null =>
  token === null
    ? null
    : async ({ action, ids }) => {
        const { done, body } = BULK[action];
        const requests = ids.map((id) => ({ action, id, body }));
        await activity.run({
          keys: ids.map((id) => actionKey({ action, id })),
          text: `${present(action)} ${count(ids)}…`,
          task: () => postEach({ requests, token }),
          toasts: (results) => outcomeToasts({ results, done }),
        });
      };
