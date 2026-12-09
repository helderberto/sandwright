import { fileURLToPath } from 'node:url';

export const READY_LABEL = 'agent-ready';
// The label on an issue whose run stopped as blocked, until a writer replies.
export const BLOCKED_LABEL = 'sandwright-blocked';
// The label on a follow-up issue that holds criteria only a person can check.
export const HITL_LABEL = 'hitl';
export const AREA_PREFIX = 'area:';
// An issue's change shouldn't change behaviour, so its run skips the fail-first step.
export const REFACTOR_LABEL = 'refactor';
export const PRIORITY = { high: 'high', normal: 'normal', low: 'low' } as const;
// Labels that move a ready issue up or down. Unlabelled is normal.
export const PRIORITY_LABELS = { high: 'priority:high', low: 'priority:low' } as const;
export const PRIORITY_RANK = { high: 0, normal: 1, low: 2 } as const;
export const ISSUE_FIELDS = 'number,title,body,url,labels,blockedBy,parent';
export const SPEC_FIELDS = 'number,title,body,comments';
export const LIST_LIMIT = '300';
export const PULL_FIELDS =
  'number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences';
export const CONTEXT_FIELDS = 'baseRefName,commits,files,statusCheckRollup,reviews';
// People with write access to the repo. Anyone else's review text is untrusted input.
export const TRUSTED_ASSOCIATIONS: readonly string[] = ['OWNER', 'MEMBER', 'COLLABORATOR'];
export const THREADS_QUERY = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) {
        nodes { isResolved path line comments(first: 50) { nodes { author { login } authorAssociation body } } }
      }
    }
  }
}`;
export const FAILED_CONCLUSIONS: readonly string[] = [
  'FAILURE',
  'TIMED_OUT',
  'CANCELLED',
  'ACTION_REQUIRED',
  'STARTUP_FAILURE',
  'ERROR',
];
export const LOG_TAIL_LINES = 50;
export const ACTIONS_JOB = /\/actions\/runs\/\d+\/job\/(\d+)/;
export const NO_SPEC = 'This issue has no parent spec.';
export const PROJECT_ISSUE_PROMPT = '.sandwright/issue-prompt.md';
export const BUILT_IN_ISSUE_PROMPT = fileURLToPath(new URL('./issue-prompt.md', import.meta.url));
export const PULL_PROMPT = fileURLToPath(new URL('./pull-prompt.md', import.meta.url));
export const REVIEWER_MARKER = '**Reviewer (agent):**';
export const AUTHOR_MARKER = '**Author (agent):**';
export const THREAD_IDS_QUERY = `query($owner: String!, $repo: String!, $number: Int!) {
  repository(owner: $owner, name: $repo) {
    pullRequest(number: $number) {
      reviewThreads(first: 100) { nodes { id comments(first: 1) { nodes { databaseId } } } }
    }
  }
}`;
export const RESOLVE_THREAD_MUTATION = `mutation($id: ID!) {
  resolveReviewThread(input: { threadId: $id }) { thread { id } }
}`;
