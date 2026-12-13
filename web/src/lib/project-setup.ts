import type { SetupStatus } from '#/dashboard';
import { CSRF_HEADER } from './post-action';

export type { SetupCheck, SetupIssue, SetupStatus } from '#/dashboard';

export interface SetupReply {
  readonly ok?: boolean;
  readonly output?: string;
  readonly repo?: string;
  readonly status: SetupStatus | null;
}

export type SetupRequest =
  | { readonly step: 'add'; readonly target: string; readonly dryRun: boolean }
  | { readonly step: 'label'; readonly repo: string; readonly number: number }
  | { readonly step: 'triage'; readonly repo: string };

// One step of adding a project, as sandwright add runs it. Null when the server refused.
export const postSetup = async ({
  request,
  token,
}: {
  readonly request: SetupRequest;
  readonly token: string;
}): Promise<SetupReply | null> => {
  const { step, ...body } = request;
  const response = await fetch(`/api/projects/${step}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: token },
    body: JSON.stringify(body),
  }).catch(() => null);
  return response?.ok === true ? ((await response.json()) as SetupReply) : null;
};
