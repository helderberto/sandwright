import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PROJECT_FILE } from './constants.ts';
import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';
import type { LoadedConfig, MachineConfig, ProjectConfig } from './types.ts';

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

export const loadMachineConfig = async (path: string): Promise<MachineConfig> =>
  parseMachineConfig(await readJson({ path, label: path }));

export const loadProjectConfig = async (repo: string): Promise<ProjectConfig> =>
  parseProjectConfig(await readJson({ path: join(repo, PROJECT_FILE), label: PROJECT_FILE }));

export const loadConfig = async ({
  machinePath,
  repo,
}: {
  machinePath: string;
  repo: string;
}): Promise<LoadedConfig> => ({
  machine: await loadMachineConfig(machinePath),
  project: await loadProjectConfig(repo),
});
