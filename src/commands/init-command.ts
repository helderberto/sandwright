import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadMachineConfig, PROJECT_DIR } from '#/config';
import { formatReport } from '#/doctor';
import { initProject, parseInitArgs, readProjectRaw, readRepoFacts, writeProjectRaw } from '#/init';
import { servicePath } from '#/service';
import { makeAsk } from './ask-yes-no.ts';
import { MACHINE_PATHS } from './constants.ts';
import { machineDoctor } from './doctor-command.ts';
import { guidedInit } from './guided-init.ts';
import { offerRepoLabels } from './labels-command.ts';
import { listedProjects } from './machine-projects.ts';
import { readMachineRaw, writeMachineRaw } from './machine-raw.ts';
import { serviceCommand } from './service-command.ts';
import { useColor } from './use-color.ts';
import { addWatch } from './watch-command.ts';

export const initCommand = async (argv: string[]) => {
  const repo = process.cwd();
  const args = parseInitArgs(argv);
  await guidedInit({
    args,
    deps: {
      ask: makeAsk({ yes: args.yes, isTTY: process.stdin.isTTY === true }),
      log: console.log,
      hasProject: async () => existsSync(join(repo, PROJECT_DIR)),
      scaffold: () => initProject(repo),
      readFacts: () => readRepoFacts(repo),
      readProject: () => readProjectRaw(repo),
      writeProject: (raw) => writeProjectRaw({ repo, raw }),
      readMachine: readMachineRaw,
      writeMachine: writeMachineRaw,
      offerLabels: (ask) => offerRepoLabels(repo, ask),
      isWatched: async () =>
        listedProjects(await loadMachineConfig(MACHINE_PATHS.configFile)).some(
          (project) => project.repo === repo,
        ),
      watch: async () => {
        await addWatch(repo);
      },
      serviceInstalled: () => {
        const path = servicePath({ platform: process.platform, home: MACHINE_PATHS.home });
        return path === null || existsSync(path);
      },
      installService: async () => {
        await serviceCommand(['install']);
      },
      doctor: async () =>
        formatReport({
          results: await machineDoctor({ repo, cwd: repo }),
          color: useColor({ isTTY: process.stdout.isTTY, env: process.env }),
        }),
    },
  });
  return 0;
};
