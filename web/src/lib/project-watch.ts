import { CSRF_HEADER } from './post-action';

export type WatchAction = 'pause' | 'resume';

// True once the dashboard paused or resumed the project's watch.
export const setProjectWatch = async ({
  id,
  action,
  token,
}: {
  readonly id: string;
  readonly action: WatchAction;
  readonly token: string;
}): Promise<boolean> => {
  const response = await fetch(`/api/projects/${encodeURIComponent(id)}/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CSRF_HEADER]: token },
    body: '{}',
  }).catch(() => null);
  return response?.ok === true;
};
