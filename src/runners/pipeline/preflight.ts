import { appendFile } from 'node:fs/promises';
import type { Preflight } from '#/shared';
import type { Sandbox } from '#/runners';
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
        shell: {
          exec: (command) => abortable({ signal, work: session.exec(command) }),
          log: (text) => appendFile(job.logPath, text),
        },
      });
    } finally {
      await session.close();
    }
  };
