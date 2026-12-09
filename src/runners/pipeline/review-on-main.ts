import { createHostGit } from '#/exec';
import { catchUpWithMain, fetchDefault } from '#/merge';
import { runReviewer } from './reviewer.ts';

// Fetched on the host: nothing in the sandbox talks to GitHub.
export const fetchMainOf = (repo: string) => async () =>
  (await fetchDefault(createHostGit(repo))).ref;

type Reviewing = Parameters<typeof runReviewer>[0];

// Reviews against current main, so what main gained after the branch was cut doesn't read as missing.
export const reviewOnMain = async ({
  sandbox,
  run,
}: {
  sandbox: { exec: Reviewing['exec']; fetchMain: () => Promise<string> };
  run: { checks: readonly string[]; log: Reviewing['log']; review: Reviewing['review'] };
}) => {
  const base = await sandbox.fetchMain().catch(() => null);
  if (base === null) {
    return runReviewer({ exec: sandbox.exec, log: run.log, review: run.review });
  }
  await catchUpWithMain({
    session: {
      exec: async (command) => {
        await run.log(`\nsandwright: before review: ${command}\n`);
        const result = await sandbox.exec(command);
        const output = `${result.stdout}${result.stderr}`;
        await run.log(`${output}\nsandwright: exit ${result.exitCode}: ${command}\n`);
        return { exitCode: result.exitCode, output };
      },
    },
    run: { base, checks: run.checks },
  });
  return runReviewer({ exec: sandbox.exec, log: run.log, review: { ...run.review, main: base } });
};
