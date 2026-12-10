import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseMachineConfig } from '#/config';
import { MACHINE_PATHS } from './constants.ts';

export const readMachineRaw = async (): Promise<Record<string, unknown>> => {
  const text = await readFile(MACHINE_PATHS.configFile, 'utf8').catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') {
        return '{}';
      }
      throw error;
    },
  );
  return JSON.parse(text) as Record<string, unknown>;
};

// Checked before it's written, so an edit never leaves a config sandwright refuses.
export const writeMachineRaw = async (raw: Readonly<Record<string, unknown>>) => {
  parseMachineConfig(raw);
  await mkdir(dirname(MACHINE_PATHS.configFile), { recursive: true });
  await writeFile(MACHINE_PATHS.configFile, `${JSON.stringify(raw, null, 2)}\n`);
};
