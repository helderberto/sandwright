import { execFile } from 'node:child_process';
import { basename } from 'node:path';
import { promisify } from 'node:util';
import { redact } from '#/shared';
import { MAX_OUTPUT_BYTES } from './constants.ts';
import { ExecError } from './exec-error.ts';
import type { Exec } from './types.ts';

const execFileAsync = promisify(execFile);

// The prefix goes before every call's arguments, and stays out of error messages.
// env adds to the process's own.
export const createExec =
  ({
    bin,
    cwd,
    prefix = [],
    env,
  }: {
    bin: string;
    cwd: string;
    prefix?: readonly string[];
    env?: Readonly<Record<string, string>>;
  }): Exec =>
  async (args) => {
    try {
      const { stdout } = await execFileAsync(bin, [...prefix, ...args], {
        cwd,
        ...(env === undefined ? {} : { env: { ...process.env, ...env } }),
        maxBuffer: MAX_OUTPUT_BYTES,
      });
      return stdout;
    } catch (error) {
      const failed = error as { stderr?: string; stdout?: string; code?: unknown };
      const stderr = failed.stderr?.trim();
      const command = [basename(bin), ...args.slice(0, 2)].join(' ');
      throw new ExecError({
        message: redact(`${command} failed: ${stderr || (error as Error).message}`),
        stdout: redact(failed.stdout ?? ''),
        exitCode: typeof failed.code === 'number' ? failed.code : null,
      });
    }
  };
