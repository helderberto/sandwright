export const VERDICT = { ready: 'agent-ready', hitl: 'hitl', unclear: 'unclear' } as const;
export const HITL_LABEL = 'hitl';
export const DECISION_TAG = 'triage-decision';
export const TRIAGE_FIELDS = 'number,title,body,labels,author,comments';
export const LIST_LIMIT = '300';
// Spec parents split into sub-issues: they are never a single agent's task.
export const SPEC_TITLE = /^spec\b/i;
// Marks sandwright's own comments, so a pass skips issues it already answered.
export const COMMENT_MARKER = '<!-- sandwright triage -->';
export const REASON_LIMIT = 1000;
export const MALFORMED_REASON =
  'The triage agent gave no decision sandwright could read, so a person should look at this issue.';
