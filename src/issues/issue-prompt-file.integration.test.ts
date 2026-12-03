import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { BUILT_IN_ISSUE_PROMPT } from './constants.ts';
import { issuePromptFile } from './issue-prompt-file.ts';

describe('issuePromptFile', () => {
  it("uses the project's own prompt when it has one", async ({ tempDir }) => {
    await mkdir(join(tempDir, '.sandwright'));
    await writeFile(join(tempDir, '.sandwright', 'issue-prompt.md'), 'Mine');

    expect(issuePromptFile(tempDir)).toBe(join(tempDir, '.sandwright', 'issue-prompt.md'));
  });

  it('falls back to the built-in prompt', ({ tempDir }) => {
    expect(issuePromptFile(tempDir)).toBe(BUILT_IN_ISSUE_PROMPT);
  });
});
