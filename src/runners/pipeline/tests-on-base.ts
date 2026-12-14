import type { FailFirst } from '#/shared';
import { readTestRun, TEST_RUN } from './read-test-run.ts';
import type { TestOnBase } from './types.ts';

// Runs a command in the run's worktree, as the sandbox does.
export type Shell = (
  command: string,
) => Promise<{ exitCode: number; stdout: string; stderr: string }>;

// Writes each command and its output to the run's log.
const logged =
  ({ exec, log }: { exec: Shell; log: (text: string) => Promise<void> }): Shell =>
  async (command) => {
    await log(`\nsandwright: fail first: ${command}\n`);
    const result = await exec(command);
    await log(`${result.stdout}${result.stderr}\nsandwright: exit ${result.exitCode}\n`);
    return result;
  };

export const quote = (text: string) => `'${text.replaceAll("'", `'\\''`)}'`;

const changedTests = async ({ exec, run }: { exec: Shell; run: Run }) => {
  const globs = run.failFirst.testFiles.map((glob) => quote(`:(glob)${glob}`));
  const { stdout } = await exec(
    `git diff --name-only --no-renames --diff-filter=AM -z ${run.base} HEAD -- ${globs.join(' ')}`,
  );
  return stdout.split('\0').filter((file) => file !== '');
};

// The base commit's code, with the given files from HEAD over it. It shares the run's node_modules.
export const baseWorktree = async ({
  exec,
  run,
  files,
}: {
  exec: Shell;
  run: Pick<Run, 'base'>;
  files: string[];
}) => {
  const dir = (await exec('mktemp -d')).stdout.trim();
  const at = quote(dir);
  await exec(`git worktree add -q --detach ${at} ${run.base}`);
  if (files.length > 0) {
    await exec(`git archive HEAD -- ${files.map(quote).join(' ')} | tar -x -C ${at}`);
  }
  await exec(`if [ -d node_modules ]; then ln -s "$PWD/node_modules" ${at}/node_modules; fi`);
  return dir;
};

export interface Run {
  readonly base: string;
  readonly failFirst: FailFirst;
}

// Each file run alone on the base commit's code, with the file itself over it.
export const filesOnBase = async ({
  exec,
  run,
  files,
}: {
  exec: Shell;
  run: Run;
  files: string[];
}): Promise<readonly TestOnBase[]> => {
  const dir = await baseWorktree({ exec, run, files });
  try {
    return await files.reduce<Promise<readonly TestOnBase[]>>(async (previous, file) => {
      const done = await previous;
      const command = run.failFirst.testCommand.replaceAll('{files}', quote(file));
      const { exitCode, stdout } = await exec(`cd ${quote(dir)} && ${command}`);
      const result = readTestRun({ exitCode, stdout });
      return [
        ...done,
        {
          file,
          failed: result === TEST_RUN.failed,
          ...(result === TEST_RUN.unloadable ? { unloadable: true } : {}),
        },
      ];
    }, Promise.resolve([]));
  } finally {
    await exec(`git worktree remove --force ${quote(dir)}`);
  }
};

// Each test file the run added or changed, run alone on the base commit's code.
export const testsOnBase = async ({
  run,
  ...shell
}: {
  exec: Shell;
  log: (text: string) => Promise<void>;
  run: Run;
}): Promise<readonly TestOnBase[]> => {
  const exec = logged(shell);
  const files = await changedTests({ exec, run });
  return files.length === 0 ? [] : filesOnBase({ exec, run, files });
};
