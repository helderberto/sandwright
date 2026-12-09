export const FOLLOW_UP_HEADING = '## Criteria only a person can check';

export const ISSUE_FIELDS = 'number,title,url,body,comments';

export const LIST_LIMIT = '100';

export const followUpMarker = (runId: string) => `<!-- sandwright:follow-up:${runId} -->`;

export const handledMarker = (commentId: string) => `<!-- sandwright:handled:${commentId} -->`;
