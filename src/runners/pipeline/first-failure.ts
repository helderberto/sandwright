import type { PreflightFailure } from '#/shared';

interface Shell {
  readonly exec: (command: string) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
  readonly log: (text: string) => Promise<void>;
}

// Runs each check in order, logging it, until one fails.
export const firstFailure = ({ checks, shell }: { checks: readonly string[]; shell: Shell }) =>
  checks.reduce<Promise<PreflightFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    await shell.log(`\nsandwright: preflight: ${command}\n`);
    const { exitCode, stdout, stderr } = await shell.exec(command);
    const output = `${stdout}${stderr}`;
    await shell.log(`${output}\nsandwright: exit ${exitCode}: ${command}\n`);
    return exitCode === 0 ? null : { command, output };
  }, Promise.resolve(null));
