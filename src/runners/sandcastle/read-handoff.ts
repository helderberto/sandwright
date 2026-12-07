import { HANDOFF_NOTE } from './handoff-prompt.ts';
import { stdout } from './stdout.ts';
import type { HandoffState } from './types.ts';

type SandboxExec = (
  command: string,
) => Promise<{ exitCode: number; stdout: string; stderr: string }>;

// What the agent left for the next one, read in the sandbox. A missing note reads as empty.
export const readHandoff = async ({
  exec,
  base,
}: {
  exec: SandboxExec;
  base: string;
}): Promise<HandoffState> => ({
  note: await stdout(exec(`cat '${HANDOFF_NOTE}' 2>/dev/null || true`)),
  log: await stdout(exec(`git log --oneline ${base}..HEAD`)),
  status: await stdout(exec('git status --short')),
});
