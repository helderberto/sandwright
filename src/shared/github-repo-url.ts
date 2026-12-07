const GITHUB_REMOTE =
  /^(?:git@github\.com:|(?:https|ssh):\/\/(?:[^@/]+@)?github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/;

// The repo's page on GitHub, or null for a remote elsewhere.
export const githubRepoUrl = (remote: string): string | null => {
  const [, owner, name] = GITHUB_REMOTE.exec(remote.trim()) ?? [];
  return owner === undefined || name === undefined ? null : `https://github.com/${owner}/${name}`;
};
