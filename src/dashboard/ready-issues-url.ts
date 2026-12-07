import { READY_LABEL } from '#/issues';

const GITHUB_REMOTE =
  /^(?:git@github\.com:|(?:https|ssh):\/\/(?:[^@/]+@)?github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/;

// The repo's open agent-ready issues on GitHub, or null for a remote elsewhere.
export const readyIssuesUrl = (remote: string): string | null => {
  const [, owner, name] = GITHUB_REMOTE.exec(remote.trim()) ?? [];
  if (owner === undefined || name === undefined) {
    return null;
  }
  const query = ['is:issue', 'is:open', `label:${READY_LABEL}`].map(encodeURIComponent).join('+');
  return `https://github.com/${owner}/${name}/issues?q=${query}`;
};
