import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PROJECT_FILE } from './constants.js';
import { parseMachineConfig } from './parse-config.js';
import { parseProjectConfig } from './parse-project-config.js';
import type { LoadedConfig } from './types.js';

const readJson = async ({ path, label }: { path: string; label: string }): Promise<unknown> => {
  const text = await readFile(path, 'utf8').catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  });
  if (text === undefined) {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    throw new Error(
      `${label}: invalid JSON (${error instanceof Error ? error.message : String(error)})`,
      {
        cause: error,
      },
    );
  }
};

export const loadConfig = async ({
  machinePath,
  repo,
}: {
  machinePath: string;
  repo: string;
}): Promise<LoadedConfig> => ({
  machine: parseMachineConfig(await readJson({ path: machinePath, label: machinePath })),
  project: parseProjectConfig(
    await readJson({ path: join(repo, PROJECT_FILE), label: PROJECT_FILE }),
  ),
});
