import { RUNS_URL } from './api';
import type { RunAction } from './types';

export const CSRF_HEADER = 'x-sandwright-csrf';

const BATCHES_URL = '/api/batches';

// A discard answers with the commits it would lose, or lost.
export type ActionOutcome =
  | {
      readonly ok: true;
      readonly message: string;
      readonly applied?: boolean;
      readonly commits?: readonly string[];
    }
  | { readonly ok: false; readonly reason: string };

export interface ActionRequest {
  readonly action: RunAction;
  // A run's id, or a batch's for stopBatch.
  readonly id: string;
  readonly body: Readonly<Record<string, unknown>>;
}

const VERBS: Readonly<Record<RunAction, string>> = {
  stop: 'stop',
  stopBatch: 'stop batch',
  retry: 'retry',
  continue: 'continue',
  discard: 'discard',
  resolve: 'resolve',
  unresolve: 'unresolve',
  approve: 'approve',
  ready: 'mark ready',
  close: 'close the pull request of',
  fail: 'report a failure',
};

export const actionUrl = ({ action, id }: Pick<ActionRequest, 'action' | 'id'>) =>
  action === 'stopBatch'
    ? `${BATCHES_URL}/${encodeURIComponent(id)}/stop`
    : `${RUNS_URL}/${encodeURIComponent(id)}/${action}`;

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

export const postAction = async ({
  request,
  token,
}: {
  readonly request: ActionRequest;
  readonly token: string;
}): Promise<ActionOutcome> => {
  const what = `${VERBS[request.action]} ${request.id}`;
  const response = await fetch(actionUrl(request), {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: token },
    body: JSON.stringify(request.body),
  }).catch(() => null);
  if (response === null) {
    return { ok: false, reason: `Couldn't reach the dashboard to ${what}.` };
  }
  const body: unknown = await response.json().catch(() => null);
  return isOutcome(body)
    ? body
    : {
        ok: false,
        reason: `The dashboard refused to ${what} (${errorOf(body)}). Reload the page: it may have restarted.`,
      };
};

// One at a time, so a refusal names its run and the record writes never race.
export const postEach = ({
  requests,
  token,
}: {
  readonly requests: readonly ActionRequest[];
  readonly token: string;
}): Promise<readonly ActionOutcome[]> =>
  requests.reduce<Promise<readonly ActionOutcome[]>>(
    async (done, request) => [...(await done), await postAction({ request, token })],
    Promise.resolve([]),
  );
