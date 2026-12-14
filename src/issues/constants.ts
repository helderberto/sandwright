import { fileURLToPath } from 'node:url';

export const PRIORITY = { high: 'high', normal: 'normal', low: 'low' } as const;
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
export const PLAN_PROMPT = fileURLToPath(new URL('./plan-prompt.md', import.meta.url));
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
export const BASE_CHECKS_QUERY = `query($owner: String!, $name: String!, $sha: GitObjectID!) {
  repository(owner: $owner, name: $name) {
    object(oid: $sha) {
      ... on Commit {
        url
        statusCheckRollup {
          state
          contexts(first: 100) {
            nodes {
              __typename
              ... on CheckRun { name conclusion }
              ... on StatusContext { context state }
            }
          }
        }
      }
    }
  }
}`;
