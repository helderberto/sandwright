import { join } from 'node:path';
import {
  CONFIG_SCOPE,
  describeSettings,
  findSetting,
  loadConfig,
  PROJECT_FILE,
  setConfigValue,
} from '#/config';

const USAGE = 'Usage: sandwright config list | get <key> | set <key> <value> [--project]';

const show = (value: unknown) => JSON.stringify(value);

const loadRows = async ({ machinePath, repo }: { machinePath: string; repo: string }) => {
  const { machine, project } = await loadConfig({ machinePath, repo });
  return describeSettings({ machine: machine.settings, project: project.settings });
};

const pad = ({ text, width }: { text: string; width: number }) => text.padEnd(width);

const listLines = (rows: Awaited<ReturnType<typeof loadRows>>) => {
  const keyWidth = Math.max(...rows.map(({ key }) => key.length)) + 2;
  const valueWidth = Math.max(...rows.map(({ value }) => show(value).length)) + 2;
  return rows.map(
    ({ key, value, source }) =>
      `${pad({ text: key, width: keyWidth })}${pad({ text: show(value), width: valueWidth })}${source}`,
  );
};

// sandwright config: shows the settings, and changes one in the machine file or, with --project, the repo's.
export const runConfig = async ({
  argv,
  machinePath,
  repo,
  out,
}: {
  argv: readonly string[];
  machinePath: string;
  repo: string;
  out: (line: string) => void;
}) => {
  const project = argv.includes('--project');
  const [command, key, text, ...extra] = argv.filter((arg) => arg !== '--project');
  if (command === 'list' && key === undefined) {
    listLines(await loadRows({ machinePath, repo })).forEach(out);
    return;
  }
  if (command === 'get' && key !== undefined && text === undefined) {
    const { key: found } = findSetting(key);
    const row = (await loadRows({ machinePath, repo })).find((entry) => entry.key === found);
    out(show(row?.value));
    return;
  }
  if (command === 'set' && key !== undefined && text !== undefined && extra.length === 0) {
    const scope = project ? CONFIG_SCOPE.project : CONFIG_SCOPE.machine;
    const path = project ? join(repo, PROJECT_FILE) : machinePath;
    const value = await setConfigValue({ path, scope, key, text });
    out(`${key} = ${show(value)} (${scope} file)`);
    return;
  }
  throw new Error(USAGE);
};
