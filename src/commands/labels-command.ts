import { loadConfig, resolveSettings } from '#/config';
import { createExec } from '#/exec';
import { parseLabelsArgs, syncLabels } from '#/labels';
import { type Ask, makeAsk } from './ask-yes-no.ts';
import { MACHINE_PATHS } from './constants.ts';
import { offerLabels } from './offer-labels.ts';

// Creates or updates a repo's labels, under the names its config maps.
const syncRepoLabels = async ({ repo, dryRun }: { repo: string; dryRun: boolean }) => {
  const { machine, project } = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo });
  return syncLabels({
    gh: createExec({ bin: 'gh', cwd: repo }),
    names: project.labels,
    extra: resolveSettings({ machine: machine.settings, project: project.settings }).labels.extra,
    dryRun,
  });
};

const LABELS_QUESTION = 'Create the GitHub labels sandwright reads?';

export const offerRepoLabels = (
  repo: string,
  ask: Ask | null = makeAsk({ yes: false, isTTY: process.stdin.isTTY }),
) =>
  offerLabels({
    confirm: ask === null ? null : () => ask(LABELS_QUESTION),
    sync: () => syncRepoLabels({ repo, dryRun: false }),
    log: console.log,
  });

export const labelsCommand = async (argv: string[]) => {
  const { repo, dryRun } = parseLabelsArgs({ argv, cwd: process.cwd() });
  (await syncRepoLabels({ repo, dryRun })).forEach((line) => console.log(line));
  return 0;
};
