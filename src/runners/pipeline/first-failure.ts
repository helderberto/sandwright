import type { PreflightFailure } from '#/shared';

interface Shell {
  readonly exec: (
    command: string,
    options?: { onLine?: (line: string) => void },
  ) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
  readonly log: (text: string) => Promise<void>;
  // Synchronous, so lines land in the log in the order they arrive.
  readonly logLine: (line: string) => void;
}

// Runs each check in order, logging it, until one fails. Output reaches the log as it arrives, so
// a slow check shows progress.
export const firstFailure = ({ checks, shell }: { checks: readonly string[]; shell: Shell }) =>
  checks.reduce<Promise<PreflightFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    await shell.log(`\nsandwright: preflight: ${command}\n`);
    const { exitCode, stdout, stderr } = await shell.exec(command, { onLine: shell.logLine });
    const output = `${stdout}${stderr}`;
    await shell.log(`${stderr}\nsandwright: exit ${exitCode}: ${command}\n`);
    return exitCode === 0 ? null : { command, output };
  }, Promise.resolve(null));
