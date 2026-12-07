import { RUNS_URL } from './api';

export const CSRF_META = 'sandwright-csrf';
export const CSRF_HEADER = 'x-sandwright-csrf';

export type ActionOutcome =
  { readonly ok: true; readonly message: string } | { readonly ok: false; readonly reason: string };

export type ResolveRuns = (ids: readonly string[], reason: string | null) => Promise<void>;

export interface ToastInput {
  readonly kind: 'success' | 'error';
  readonly text: string;
}

// The write token the server put in the page. Null in LAN mode, which can't write.
export const readCsrfToken = (): string | null =>
  document.querySelector<HTMLMetaElement>(`meta[name="${CSRF_META}"]`)?.content ?? null;

const isOutcome = (body: unknown): body is ActionOutcome =>
  typeof body === 'object' &&
  body !== null &&
  'ok' in body &&
  (('message' in body && typeof body.message === 'string') ||
    ('reason' in body && typeof body.reason === 'string'));

const errorOf = (body: unknown) =>
  typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
    ? body.error
    : 'no answer';

const resolveOne = async ({
  id,
  reason,
  token,
}: {
  readonly id: string;
  readonly reason: string | null;
  readonly token: string;
}): Promise<ActionOutcome> => {
  const response = await fetch(`${RUNS_URL}/${encodeURIComponent(id)}/resolve`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: token },
    body: JSON.stringify({ reason }),
  }).catch(() => null);
  if (response === null) {
    return { ok: false, reason: `Couldn't reach the dashboard to resolve ${id}.` };
  }
  const body: unknown = await response.json().catch(() => null);
  return isOutcome(body)
    ? body
    : {
        ok: false,
        reason: `The dashboard refused to resolve ${id} (${errorOf(body)}). Reload the page: it may have restarted.`,
      };
};

// One at a time, so a refusal names its run and the record writes never race.
export const resolveRuns = ({
  ids,
  reason,
  token,
}: {
  readonly ids: readonly string[];
  readonly reason: string | null;
  readonly token: string;
}): Promise<readonly ActionOutcome[]> =>
  ids.reduce<Promise<readonly ActionOutcome[]>>(
    async (done, id) => [...(await done), await resolveOne({ id, reason, token })],
    Promise.resolve([]),
  );

// One toast for what worked, and one per refusal, with its reason.
export const resolveToasts = (results: readonly ActionOutcome[]): readonly ToastInput[] => {
  const resolved = results.flatMap((result) => (result.ok ? [result.message] : []));
  const refusals = results.flatMap((result) => (result.ok ? [] : [result.reason]));
  const summary = resolved.length > 1 ? [`Resolved ${resolved.length} runs.`] : resolved;
  return [
    ...summary.map((text) => ({ kind: 'success' as const, text })),
    ...refusals.map((text) => ({ kind: 'error' as const, text })),
  ];
};

// Resolves runs and shows how it went, or null when the page can't write.
export const createResolve = ({
  token,
  show,
}: {
  readonly token: string | null;
  readonly show: (toasts: readonly ToastInput[]) => void;
}): ResolveRuns | null =>
  token === null
    ? null
    : async (ids, reason) => {
        show(resolveToasts(await resolveRuns({ ids, reason, token })));
      };
