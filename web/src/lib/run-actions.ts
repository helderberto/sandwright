import { postAction, postEach, type ActionOutcome, type ActionRequest } from './post-action';

export type { ActionOutcome, ActionRequest } from './post-action';

export const CSRF_META = 'sandwright-csrf';

export type ResolveRuns = (ids: readonly string[], reason: string | null) => Promise<void>;

// Runs one action on one run, or a batch, shows how it went, and returns the answer.
export type ActOnRun = (request: ActionRequest) => Promise<ActionOutcome>;

export interface BulkRequest {
  readonly action: 'continue' | 'retry' | 'discard';
  readonly ids: readonly string[];
}

export type ActOnRuns = (request: BulkRequest) => Promise<void>;

export interface ToastInput {
  readonly kind: 'success' | 'error';
  readonly text: string;
  // Offered as a button while the toast shows.
  readonly undo?: () => void;
}

type Show = (toasts: readonly ToastInput[]) => void;

// The write token the server put in the page. Null in LAN mode, which can't write.
export const readCsrfToken = (): string | null =>
  document.querySelector<HTMLMetaElement>(`meta[name="${CSRF_META}"]`)?.content ?? null;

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

// Resolves runs and shows how it went, or null when the page can't write.
export const createResolve = ({
  token,
  show,
}: {
  readonly token: string | null;
  readonly show: Show;
}): ResolveRuns | null =>
  token === null
    ? null
    : async (ids, reason) => {
        show(resolveToasts(await resolveRuns({ ids, reason, token })));
      };

const isPreview = (outcome: ActionOutcome) => outcome.ok && outcome.applied === false;

// A discard preview shows no toast: the drawer lists what it would delete.
export const createAct = ({
  token,
  show,
}: {
  readonly token: string | null;
  readonly show: Show;
}): ActOnRun | null =>
  token === null
    ? null
    : async (request) => {
        const outcome = await postAction({ request, token });
        if (!isPreview(outcome)) {
          show(outcomeToasts({ results: [outcome], done: '' }));
        }
        return outcome;
      };

const BULK = {
  continue: { done: 'Continued', body: {} },
  retry: { done: 'Retried', body: {} },
  // The count was confirmed before: each discard goes through without a preview.
  discard: { done: 'Discarded', body: { confirm: true } },
} as const;

export const createBulk = ({
  token,
  show,
}: {
  readonly token: string | null;
  readonly show: Show;
}): ActOnRuns | null =>
  token === null
    ? null
    : async ({ action, ids }) => {
        const { done, body } = BULK[action];
        const requests = ids.map((id) => ({ action, id, body }));
        show(outcomeToasts({ results: await postEach({ requests, token }), done }));
      };
