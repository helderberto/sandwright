import type { Exec } from '#/exec';

const LIMIT = '300';

// The latest closed issues in a repo, so the dashboard knows which runs' issues are spent.
export const fetchClosedIssues = async (gh: Exec): Promise<readonly string[]> => {
  const issues = JSON.parse(
    await gh(['issue', 'list', '--state', 'closed', '--limit', LIMIT, '--json', 'url']),
  ) as readonly { readonly url: string }[];
  return issues.map(({ url }) => url);
};
