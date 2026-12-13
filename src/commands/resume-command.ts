import { createInterface } from 'node:readline/promises';
import { loadConfig, loadMachineConfig, resolveSettings } from '#/config';
import { createExec, createHostGit } from '#/exec';
import { parseResumeArgs, resumeBatches } from '#/resume';
import { createSaveRecord, readRunRecords } from '#/run-state';
import { actionDeps } from './action-deps.ts';
import { machineSecrets } from './agent-secrets.ts';
import { MACHINE_PATHS } from './constants.ts';
import { listedProjects } from './machine-projects.ts';
import { publishDone } from './publish-done.ts';
import { tellRunningRuns } from './tell-running-runs.ts';

const confirm = async () => {
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^y(es)?$/i.test((await prompt.question('Resume these? [y/N] ')).trim());
  } finally {
    prompt.close();
  }
};

const SETTLE_MS = 1000;

const settle = () => new Promise<void>((done) => setTimeout(done, SETTLE_MS));

export const resumeCommand = async (argv: string[]) =>
  resumeBatches({
    ...parseResumeArgs(argv),
    confirm: process.stdin.isTTY ? confirm : null,
    batchesDir: MACHINE_PATHS.batchesDir,
    listed: listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile)).map(
      ({ repo }) => repo,
    ),
    settle,
    actions: actionDeps(),
    publish: async (input) => {
      const { machine, project } = await loadConfig({
        machinePath: MACHINE_PATHS.configFile,
        repo: input.record.repo,
      });
      return publishDone(input, {
        gh: createExec({ bin: 'gh', cwd: input.record.repo }),
        git: createHostGit(input.record.repo),
        secrets: machineSecrets([input.record.repo]),
        labels: project.labels,
        settings: resolveSettings({ machine: machine.settings, project: project.settings }),
        save: createSaveRecord({ dir: MACHINE_PATHS.runsDir, warn: console.warn }),
        holdPaths: project.holdPaths,
        merged: (merged) =>
          tellRunningRuns({
            gh: createExec({ bin: 'gh', cwd: input.record.repo }),
            dir: MACHINE_PATHS.controlDir,
            records: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
            merged,
          }),
      });
    },
    log: console.log,
  });
