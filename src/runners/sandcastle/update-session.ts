import type { UpdateSession } from '#/merge';
import type { Job } from '#/shared';
import { mainMovedPrompt } from './main-moved-prompt.ts';

// The part of a sandbox the update needs: a command, and an agent pass.
interface UpdateSandbox {
  readonly exec: (command: string) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
  readonly pass: (input: { prompt: string; maxIterations: number }) => Promise<void>;
}

export const updateSession = ({
  sandbox,
  run,
}: {
  sandbox: UpdateSandbox;
  run: {
    job: Pick<Job, 'checks' | 'maxIterations'>;
    task: string;
    base: string;
    log: (text: string) => Promise<void>;
  };
}): UpdateSession => ({
  exec: async (command) => {
    await run.log(`\nsandwright: ${run.base} moved: ${command}\n`);
    const result = await sandbox.exec(command);
    const output = `${result.stdout}${result.stderr}`;
    await run.log(`${output}\nsandwright: exit ${result.exitCode}: ${command}\n`);
    return { exitCode: result.exitCode, output };
  },
  fix: (failure) =>
    sandbox.pass({
      prompt: mainMovedPrompt({ task: run.task, checks: run.job.checks, base: run.base, failure }),
      maxIterations: run.job.maxIterations,
    }),
});
