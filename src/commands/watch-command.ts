import { existsSync } from 'node:fs';
import { loadMachineConfig } from '#/config';
import { keepWatched } from './keep-watched.ts';
import { formatProjects, parseWatchArgs, withoutProject, withProject } from '#/projects';
import { MACHINE_PATHS } from './constants.ts';
import { offerRepoLabels } from './labels-command.ts';
import { readMachineRaw, writeMachineRaw } from './machine-raw.ts';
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

// How often a repo left to another watch is checked, to take it back once that watch is gone.
const TAKE_BACK_MS = 60_000;

const stopSignal = () => {
  const stopping = new AbortController();
  process.once('SIGINT', () => stopping.abort());
  process.once('SIGTERM', () => stopping.abort());
  return stopping.signal;
};

// True after the pause, false once the watch is stopping.
const pause = (signal: AbortSignal) =>
  new Promise<boolean>((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const timer = setTimeout(() => resolve(true), TAKE_BACK_MS);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve(false);
      },
      { once: true },
    );
  });

// A repo another process already watches, such as one sandwright resume restarted, stays with it
// until that watch is gone. Then this watch takes it back, so no listed repo goes unwatched.
const watchAll = async () => {
  const config = await loadMachineConfig(MACHINE_PATHS.configFile);
  const projects = listedProjects(config);
  if (projects.length === 0) {
    console.log(formatProjects([]));
    return 1;
  }
  const watched = (await liveWatches()).map(({ repo }) => repo);
  const own = projects.filter(({ repo }) => !watched.includes(repo));
  const deferred = projects.filter(({ repo }) => watched.includes(repo));
  deferred.forEach(({ repo }) =>
    console.log(`${repo}: another watch covers it. Watching it here once that watch stops.`),
  );
  process.setMaxListeners(process.getMaxListeners() + projects.length * LISTENERS_PER_PROJECT + 2);
  const signal = stopSignal();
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
  const startOne = (project: (typeof projects)[number]) =>
    runBatch({ argv: projectArgv(project), queued: async () => {} });
  await Promise.all([
    watchProjects({ projects: own, start: startOne, warn: console.warn }),
    keepWatched({
      deferred,
      liveRepos: async () => (await liveWatches()).map(({ repo }) => repo),
      start: (project) =>
        watchProjects({ projects: [project], start: startOne, warn: console.warn }),
      log: console.log,
      wait: () => pause(signal),
    }),
  ]);
  stopReport?.();
  return 0;
};

// Lists the repo in the machine config, and says what it found.
export const addWatch = async (repo: string) => {
  if (!existsSync(repo)) {
    console.error(`${repo} not found.`);
    return 'missing';
  }
  const raw = await readMachineRaw();
  const next = withProject({ raw, repo, home: MACHINE_PATHS.home });
  if (next === raw) {
    console.log(`${repo} is already watched.`);
    return 'already';
  }
  await writeMachineRaw(next);
  console.log(`Watching ${repo}. ${SERVICE_HINT}`);
  return 'added';
};

const add = async (repo: string) => {
  const result = await addWatch(repo);
  if (result === 'added') {
    await offerRepoLabels(repo);
  }
  return result === 'missing' ? 1 : 0;
};

const remove = async (repo: string) => {
  const next = withoutProject({ raw: await readMachineRaw(), repo, home: MACHINE_PATHS.home });
  if (next === null) {
    console.error(`${repo} isn't in projects.`);
    return 1;
  }
  await writeMachineRaw(next);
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
