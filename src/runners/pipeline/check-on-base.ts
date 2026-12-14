import { baseWorktree, quote, type Shell } from './tests-on-base.ts';

// Whether a check's command fails on the run's base commit too, run in a throwaway worktree.
export const checkOnBase = async ({
  exec: run,
  log,
  command,
  run: { base },
}: {
  exec: Shell;
  log: (text: string) => Promise<void>;
  run: { base: string };
  command: string;
}) => {
  const exec: Shell = async (text) => {
    await log(`\nsandwright: on base: ${text}\n`);
    const result = await run(text);
    await log(`${result.stdout}${result.stderr}\nsandwright: exit ${result.exitCode}\n`);
    return result;
  };
  const dir = await baseWorktree({ exec, run: { base }, files: [] });
  try {
    return (await exec(`cd ${quote(dir)} && ${command}`)).exitCode !== 0;
  } finally {
    await exec(`git worktree remove --force ${quote(dir)}`);
  }
};
