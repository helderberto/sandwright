import { CSRF_HEADER } from './post-action';

export interface SetupIssue {
  readonly number: number;
  readonly title: string;
  readonly url: string;
}

export interface SetupCheck {
  readonly label: string;
  readonly status: 'ok' | 'warn' | 'fail';
  readonly detail: string;
  readonly fix: string | null;
}

export interface SetupStatus {
  readonly repo: string;
  readonly watched: boolean;
  readonly checks: readonly SetupCheck[];
  readonly ready: readonly SetupIssue[];
  readonly unlabelled: readonly SetupIssue[];
}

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
