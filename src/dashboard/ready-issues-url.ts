import { READY_LABEL } from '#/issues';
import { githubRepoUrl } from '#/shared';

// The repo's open agent-ready issues on GitHub, or null for a remote elsewhere.
export const readyIssuesUrl = (remote: string): string | null => {
  const repo = githubRepoUrl(remote);
  if (repo === null) {
    return null;
  }
  const query = ['is:issue', 'is:open', `label:${READY_LABEL}`].map(encodeURIComponent).join('+');
  return `${repo}/issues?q=${query}`;
};
