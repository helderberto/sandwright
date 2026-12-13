import { appendFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import type { Preflight } from '#/shared';
import type { Sandbox } from '#/runners';
import { BUILT_IN_STACKS, packageDependencies, serialRerun } from '#/stacks';
import { abortable } from './abortable.ts';
import { firstFailure } from './first-failure.ts';

// The same sandbox and setup a run gets, on a fresh branch from the base, with no agent.
// A failure reruns its test files serially, unless the caller turns that off: a check of main
// after a merge must fail on what only fails in parallel too.
export const createPreflight =
  ({
    sandbox,
    secrets,
    serialRerun: rerunSerially = true,
  }: {
    sandbox: Sandbox;
    secrets: Readonly<Record<string, string>>;
    serialRerun?: boolean;
  }): Preflight =>
  async (job, signal) => {
    const session = await sandbox.create({ job, secrets });
    const exec: Parameters<typeof firstFailure>[0]['shell']['exec'] = (command, options) =>
      abortable({ signal, work: session.exec(command, options) });
    const dependencies = async () => {
      const { exitCode, stdout } = await exec('cat package.json');
      return exitCode === 0 ? packageDependencies(stdout) : [];
    };
    try {
      return await firstFailure({
        checks: job.checks,
        rerun: async (output) =>
          rerunSerially
            ? serialRerun({
                stacks: job.stacks ?? BUILT_IN_STACKS,
                output,
                dependencies,
              })
            : null,
        shell: {
          exec,
          log: (text) => appendFile(job.logPath, text),
          logLine: (line) => appendFileSync(job.logPath, `${line}\n`),
        },
      });
    } finally {
      await session.close();
    }
  };
