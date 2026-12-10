import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { loadMachineConfig, parseMachineConfig } from '#/config';
import { formatProjects, parseWatchArgs, withoutProject, withProject } from '#/projects';
import { MACHINE_PATHS } from './constants.ts';
import { offerRepoLabels } from './labels-command.ts';
import { projectArgv } from './project-argv.ts';
import { listedProjects, liveWatches, projectStatusesNow } from './machine-projects.ts';
import { sendMorningReport } from './morning-report.ts';
import { startReportSchedule } from './report-schedule.ts';
import { runBatch } from './run-command.ts';
import { watchProjects } from './watch-projects.ts';

const SERVICE_HINT =
  'If sandwright service is installed, run sandwright service install again so login starts the watch.';

// Each project's batch adds its own Ctrl-C handlers to the one process.
const LISTENERS_PER_PROJECT = 4;

const REPORT_CHECK_MS = 60_000;

const readRaw = async (): Promise<Record<string, unknown>> => {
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
const writeRaw = async (raw: Readonly<Record<string, unknown>>) => {
  parseMachineConfig(raw);
  await mkdir(dirname(MACHINE_PATHS.configFile), { recursive: true });
  await writeFile(MACHINE_PATHS.configFile, `${JSON.stringify(raw, null, 2)}\n`);
};

// A repo another process already watches, such as one sandwright resume restarted, stays with it.
const watchAll = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile);
  const projects = listedProjects(config);
  if (projects.length === 0) {
    console.log(formatProjects([]));
    return 1;
  }
  const watched = (await liveWatches()).map(({ repo }) => repo);
  const own = projects.filter(({ repo }) => !watched.includes(repo));
  projects
    .filter(({ repo }) => watched.includes(repo))
    .forEach(({ repo }) => console.log(`${repo}: another watch already covers it. Leaving it.`));
  process.setMaxListeners(process.getMaxListeners() + own.length * LISTENERS_PER_PROJECT);
  const stopReport =
    config.report === undefined
      ? null
      : startReportSchedule({
          tick: () =>
            sendMorningReport({
              at: config.report?.at ?? '',
              repos: projects.map(({ repo }) => repo),
            }),
          intervalMs: REPORT_CHECK_MS,
        });
  await watchProjects({
    projects: own,
    start: (project) => runBatch({ argv: projectArgv(project), queued: async () => {} }),
    warn: console.warn,
  });
  stopReport?.();
  return 0;
};

const add = async (repo: string) => {
  if (!existsSync(repo)) {
    console.error(`${repo} not found.`);
    return 1;
  }
  const raw = await readRaw();
  const next = withProject({ raw, repo, home: MACHINE_PATHS.home });
  if (next === raw) {
    console.log(`${repo} is already watched.`);
    return 0;
  }
  await writeRaw(next);
  console.log(`Watching ${repo}. ${SERVICE_HINT}`);
  await offerRepoLabels(repo);
  return 0;
};

const remove = async (repo: string) => {
  const next = withoutProject({ raw: await readRaw(), repo, home: MACHINE_PATHS.home });
  if (next === null) {
    console.error(`${repo} isn't in projects.`);
    return 1;
  }
  await writeRaw(next);
  console.log(`No longer watching ${repo}. A running sandwright watch keeps it until it restarts.`);
  return 0;
};

export const watchCommand = async (argv: string[]) => {
  const args = parseWatchArgs({ argv, cwd: process.cwd() });
  switch (args.action) {
    case 'watch':
      return watchAll();
    case 'list':
      console.log(formatProjects(await projectStatusesNow()));
      return 0;
    case 'add':
      return add(args.repo);
    case 'rm':
      return remove(args.repo);
  }
};
