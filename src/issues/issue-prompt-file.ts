import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BUILT_IN_ISSUE_PROMPT, PROJECT_ISSUE_PROMPT } from './constants.ts';

export const issuePromptFile = (repo: string) => {
  const own = join(repo, PROJECT_ISSUE_PROMPT);
  return existsSync(own) ? own : BUILT_IN_ISSUE_PROMPT;
};
