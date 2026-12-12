import type { Exec } from '#/exec';
import { closedIssuesIn } from '#/issues';

// GitHub is asked at most this often; the page asks each time it loads.
const TTL_MS = 120_000;

// Every project's closed issue urls, kept for two minutes. A project whose gh fails adds none.
export const closedIssuesOf = ({
  repos,
  gh,
  now = Date.now,
}: {
  readonly repos: () => Promise<readonly string[]>;
  readonly gh: (repo: string) => Exec;
  readonly now?: () => number;
}) => {
  const cache = new Map<'last', { readonly at: number; readonly urls: readonly string[] }>();
  return async (): Promise<readonly string[]> => {
    const last = cache.get('last');
    if (last !== undefined && now() - last.at < TTL_MS) {
      return last.urls;
    }
    const urls = await closedIssuesIn({ repos: await repos(), gh });
    cache.set('last', { at: now(), urls });
    return urls;
  };
};
