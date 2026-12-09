import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PROJECT_FILE } from './constants.ts';
import { defaultChecks, defaultTestCommand, LOCKFILES } from './default-checks.ts';
import { asRecord } from './parse-config.ts';
import { parseMachineConfig } from './parse-config.ts';
import { parseProjectConfig } from './parse-project-config.ts';
import type { LoadedConfig, MachineConfig, ProjectConfig } from './types.ts';

export const readJson = async ({
  path,
  label,
}: {
  path: string;
  label: string;
}): Promise<unknown> => {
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

const readScripts = async (repo: string) => {
  const manifest = asRecord({
    file: 'package.json',
    path: '',
    value: await readJson({ path: join(repo, 'package.json'), label: 'package.json' }),
  });
  const scripts = asRecord({ file: 'package.json', path: 'scripts', value: manifest.scripts });
  return Object.fromEntries(
    Object.entries(scripts).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
};

const readProject = async (repo: string) => ({
  scripts: await readScripts(repo),
  lockfiles: LOCKFILES.filter((lockfile) => existsSync(join(repo, lockfile))),
});

export const loadProjectConfig = async (repo: string): Promise<ProjectConfig> => {
  const config = parseProjectConfig(
    await readJson({ path: join(repo, PROJECT_FILE), label: PROJECT_FILE }),
  );
  if (config.checks !== null && config.testCommand !== null) {
    return config;
  }
  const project = await readProject(repo);
  return {
    ...config,
    checks: config.checks ?? defaultChecks(project),
    testCommand: config.testCommand ?? defaultTestCommand(project),
  };
};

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
