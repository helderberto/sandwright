const REF = /\/(pull|issues)\/(\d+)/;

// A GitHub link as a person reads it: PR #221, Issue #17.
export const githubRef = (url: string): string => {
  const match = REF.exec(url);
  if (match === null) {
    return 'Link';
  }
  return `${match[1] === 'pull' ? 'PR' : 'Issue'} #${match[2]}`;
};
