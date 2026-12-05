import { execFile } from 'node:child_process';
import { basename } from 'node:path';
import { promisify } from 'node:util';
import { redact } from '#/shared';
import type { Exec } from './types.ts';

const execFileAsync = promisify(execFile);
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;

export const createExec =
  ({ bin, cwd }: { bin: string; cwd: string }): Exec =>
  async (args) => {
    try {
      const { stdout } = await execFileAsync(bin, [...args], { cwd, maxBuffer: MAX_OUTPUT_BYTES });
      return stdout;
    } catch (error) {
      const stderr = (error as { stderr?: string }).stderr?.trim();
      const command = [basename(bin), ...args.slice(0, 2)].join(' ');
      // eslint-disable-next-line preserve-caught-error -- the cause holds the output before redaction
      throw new Error(redact(`${command} failed: ${stderr || (error as Error).message}`));
    }
  };
