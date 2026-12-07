import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { text } from 'node:stream/consumers';

// The user's own status line command, run in a shell as Claude Code would, fed the same stdin.
export const runThen = async ({ command, stdin }: { command: string; stdin: string }) => {
  const child = spawn(command, { shell: true, stdio: ['pipe', 'pipe', 'inherit'] });
  // A command may exit without reading its input; the broken pipe is not an error for us.
  child.stdin.on('error', () => undefined);
  child.stdin.end(stdin);
  const [output] = await Promise.all([text(child.stdout), once(child, 'close')]);
  return output;
};
