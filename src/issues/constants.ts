import { fileURLToPath } from 'node:url';

export const READY_LABEL = 'agent-ready';
export const ISSUE_FIELDS = 'number,title,body,labels,blockedBy,parent';
export const SPEC_FIELDS = 'number,title,body,comments';
export const LIST_LIMIT = '300';
export const NO_SPEC = 'This issue has no parent spec.';
export const PROJECT_ISSUE_PROMPT = '.sandwright/issue-prompt.md';
export const BUILT_IN_ISSUE_PROMPT = fileURLToPath(new URL('./issue-prompt.md', import.meta.url));
// A branch that changes these could run code with the repo's secrets as soon as it's pushed.
export const GUARDED_DIR = '.github/';
