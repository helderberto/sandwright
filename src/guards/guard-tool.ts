import { checkBash } from './check-bash.ts';
import { checkEdit } from './check-edit.ts';
import type { HookInput } from './types.ts';

const EDIT_TOOLS: readonly string[] = ['Edit', 'Write', 'MultiEdit'];

export const guardTool = ({ tool_name: tool, cwd, tool_input: input }: HookInput) => {
  if (tool === 'Bash') {
    return checkBash({ command: input.command ?? '', cwd });
  }
  if (EDIT_TOOLS.includes(tool)) {
    return checkEdit({ input, cwd });
  }
  return null;
};
