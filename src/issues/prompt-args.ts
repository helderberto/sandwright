import { NO_SPEC } from './constants.js';
import type { Issue, Spec } from './types.js';

const specText = (spec: Spec | null) => {
  if (spec === null) {
    return NO_SPEC;
  }
  const comments =
    spec.comments.length === 0
      ? ''
      : `\n\n### Comments on the spec\n\n${spec.comments.join('\n\n---\n\n')}`;
  return `#${spec.number} ${spec.title}\n\n${spec.body}${comments}`;
};

export const issuePromptArgs = ({ issue, spec }: { issue: Issue; spec: Spec | null }) => ({
  ISSUE_NUMBER: String(issue.number),
  ISSUE_TITLE: issue.title,
  ISSUE_BODY: issue.body,
  SPEC: specText(spec),
});
