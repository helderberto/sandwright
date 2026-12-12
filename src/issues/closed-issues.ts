import type { Exec } from '#/exec';

const LIMIT = '300';

const closedIn = async (gh: Exec): Promise<readonly string[]> => {
  const issues = JSON.parse(
    await gh(['issue', 'list', '--state', 'closed', '--limit', LIMIT, '--json', 'url']),
  ) as readonly { readonly url: string }[];
  return issues.map(({ url }) => url);
};

// The latest closed issues across repos, so a run whose issue closed leaves Needs attention.
// A repo whose gh fails adds none.
export const closedIssuesIn = async ({
  repos,
  gh,
}: {
  readonly repos: readonly string[];
  readonly gh: (repo: string) => Exec;
}): Promise<readonly string[]> =>
  (await Promise.all(repos.map((repo) => closedIn(gh(repo)).catch(() => [])))).flat();
