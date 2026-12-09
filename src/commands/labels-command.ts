import { createInterface } from 'node:readline/promises';
import { loadConfig, resolveSettings } from '#/config';
import { createExec } from '#/exec';
import { parseLabelsArgs, syncLabels } from '#/labels';
import { MACHINE_PATHS } from './constants.ts';
import { offerLabels } from './offer-labels.ts';

// Creates or updates a repo's labels, under the names its config maps.
const syncRepoLabels = async ({ repo, dryRun }: { repo: string; dryRun: boolean }) => {
  const { machine, project } = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo });
  return syncLabels({
    gh: createExec({ bin: 'gh', cwd: repo }),
    names: project.labels,
    extra: resolveSettings([machine.settings, project.settings]).labels.extra,
    dryRun,
  });
};

const confirmLabels = async () => {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^y(es)?$/i.test(
      (await prompt.question('Create the GitHub labels sandwright reads? [y/N] ')).trim(),
    );
  } finally {
    prompt.close();
  }
};

export const offerRepoLabels = (repo: string) =>
  offerLabels({
    confirm: process.stdin.isTTY ? confirmLabels : null,
    sync: () => syncRepoLabels({ repo, dryRun: false }),
    log: console.log,
  });

export const labelsCommand = async (argv: string[]) => {
  const { repo, dryRun } = parseLabelsArgs({ argv, cwd: process.cwd() });
  (await syncRepoLabels({ repo, dryRun })).forEach((line) => console.log(line));
  return 0;
};
