import { appendFileSync } from 'node:fs';
import { appendFile } from 'node:fs/promises';
import type { Preflight } from '#/shared';
import type { Sandbox } from '#/runners';
import { BUILT_IN_STACKS, serialRerun } from '#/stacks';
import { abortable } from './abortable.ts';
import { firstFailure } from './first-failure.ts';

// The same sandbox and setup a run gets, on a fresh branch from the base, with no agent.
export const createPreflight =
  ({
    sandbox,
    secrets,
  }: {
    sandbox: Sandbox;
    secrets: Readonly<Record<string, string>>;
  }): Preflight =>
  async (job, signal) => {
    const session = await sandbox.create({ job, secrets });
    try {
      return await firstFailure({
        checks: job.checks,
        rerun: (output) => serialRerun({ stacks: job.stacks ?? BUILT_IN_STACKS, output }),
        shell: {
          exec: (command, options) => abortable({ signal, work: session.exec(command, options) }),
          log: (text) => appendFile(job.logPath, text),
          logLine: (line) => appendFileSync(job.logPath, `${line}\n`),
        },
      });
    } finally {
      await session.close();
    }
  };
