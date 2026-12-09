import type { IssueRef } from '#/shared';

// Fills pullRequest.title. The config checked its placeholders, so each is known here.
export const pullTitle = ({
  template,
  issue,
}: {
  template: string;
  issue: Pick<IssueRef, 'number' | 'title' | 'refactor'>;
}) => {
  const values: Readonly<Record<string, string>> = {
    type: issue.refactor === true ? 'refactor' : 'feat',
    title: issue.title,
    issue: String(issue.number),
  };
  return template.replace(/\{(\w+)\}/g, (token, name: string) => values[name] ?? token);
};
