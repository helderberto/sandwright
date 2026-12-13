import { checkBash } from './check-bash.ts';
import { checkEdit } from './check-edit.ts';
import type { GuardContext, HookInput } from './types.ts';

const EDIT_TOOLS: readonly string[] = ['Edit', 'Write', 'MultiEdit'];

// current: the target file's text, for the one case that needs it. Only edit tools use it:
// a shell write can't be evaluated, so the publish hold decides on it.
export const guardTool = (
  { tool_name: tool, cwd, tool_input: input }: HookInput,
  { checkPaths = [], current }: Omit<GuardContext, 'cwd'> = {},
) => {
  if (tool === 'Bash') {
    return checkBash({ command: input.command ?? '', cwd, checkPaths });
  }
  if (EDIT_TOOLS.includes(tool)) {
    return checkEdit({ input, cwd, checkPaths, current });
  }
  return null;
};
