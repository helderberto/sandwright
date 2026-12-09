import { join } from 'node:path';
import { PROJECT_ENV_FILE, readEnvFile } from '#/config';
import { MACHINE_PATHS } from './constants.ts';
import { ENV_KEYS } from './env-keys.ts';

type EnvSource = Readonly<Record<string, string | undefined>>;

// Every value of the agent's keys, in any source: each could reach a log, an error or a diff.
export const agentSecrets = (sources: readonly EnvSource[]): readonly string[] => [
  ...new Set(
    sources.flatMap((source) =>
      ENV_KEYS.flatMap((key) => {
        const value = source[key];
        return value ? [value] : [];
      }),
    ),
  ),
];

const readOrNothing = (path: string): EnvSource => {
  try {
    return readEnvFile(path);
  } catch {
    return {};
  }
};

// The values sandwright knows for these repos, only ever to mask them: never print one.
export const readAgentSecrets = ({
  repos,
  machine,
}: {
  repos: readonly string[];
  machine: { envFile: string; host: EnvSource };
}) =>
  agentSecrets([
    ...repos.map((repo) => readOrNothing(join(repo, PROJECT_ENV_FILE))),
    readOrNothing(machine.envFile),
    machine.host,
  ]);

// This machine's: the dashboard and the MCP server read them fresh for each request.
export const machineSecrets = (repos: readonly string[]) =>
  readAgentSecrets({ repos, machine: { envFile: MACHINE_PATHS.envFile, host: process.env } });
