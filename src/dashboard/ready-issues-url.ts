import type { LabelNames } from '#/labels';
import { githubRepoUrl } from '#/shared';

// The repo's open ready issues on GitHub, or null for a remote elsewhere.
export const readyIssuesUrl = ({
  remote,
  labels,
}: {
  remote: string;
  labels: LabelNames;
}): string | null => {
  const repo = githubRepoUrl(remote);
  if (repo === null) {
    return null;
  }
  const query = ['is:issue', 'is:open', `label:${labels.ready}`].map(encodeURIComponent).join('+');
  return `${repo}/issues?q=${query}`;
};
