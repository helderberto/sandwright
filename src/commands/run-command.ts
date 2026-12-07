import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { styleText } from 'node:util';
import { holdStartLock, lineageFromEnv, startLockFromEnv } from '#/actions';
import {
  checkCopyPaths,
  expandHome,
  findBriefs,
  loadConfig,
  PROJECT_ENV_FILE,
  readEnvFile,
  resolvePlan,
} from '#/config';
import { DOCTOR_HINT, isSetupError, withDoctorHint } from '#/doctor';
import { prepareHost, sandboxPath, versionManagerAccess } from '#/host-setup';
import { createExec, createHostGit } from '#/exec';
import { batchStamp } from '#/job';
import { keepAwakeFor, keepingAwake } from '#/keep-awake';
import { parseRunArgs } from '#/plan';
import { createSaveRecord, pruneRunRecords, publishedRecord, type TrackedRun } from '#/run-state';
import { SANDBOX } from '#/shared';
import { createSandcastleRunner } from '#/runners';
import { formatSummary } from '#/summary';
import { agentEnv } from './agent-env.ts';
import { batchRecords, readBase } from './batch-records.ts';
import { MACHINE_PATHS, SEATBELT_TMPDIR } from './constants.ts';
import { planJobs } from './plan-jobs.ts';
import { publishReports } from './publish-reports.ts';
import { runJobs } from './run-jobs.ts';
import { stopOnCtrlC } from './stop-on-ctrl-c.ts';

// Setup problems doctor checks end with a pointer to it.
const hinted = <T>(make: () => T): T => {
  try {
    return make();
  } catch (error) {
    throw new Error(withDoctorHint(error instanceof Error ? error.message : String(error)), {
      cause: error,
    });
  }
};

const checkSkillsDir = (skillsDir: string | null) => {
  if (skillsDir !== null && !existsSync(skillsDir)) {
    throw new Error(
      withDoctorHint(
        `skillsDir ${skillsDir} not found. Clone your skills there, or fix skillsDir in ~/.config/sandwright/config.json`,
      ),
    );
  }
};

const outcomeOf = (tracked: TrackedRun | Error | undefined) => {
  if (tracked === undefined) {
    return new Error('No outcome');
  }
  return tracked instanceof Error ? tracked : tracked.outcome;
};

const notify = (message: string) => {
  execFile(
    'osascript',
    ['-e', `display notification "${message}" with title "sandwright"`],
    () => {},
  );
};

// queued: called once this run's records are written, so a retry or continue may start again.
const runBatch = async ({ argv, queued }: { argv: string[]; queued: () => Promise<void> }) => {
  const cli = parseRunArgs({ argv, cwd: process.cwd() });
  const config = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo: cli.repo });
  const briefs =
    cli.issues !== null || cli.briefs.length > 0 ? cli.briefs : await findBriefs(cli.repo);
  const plan = resolvePlan({ cli: { ...cli, briefs }, ...config });
  await checkCopyPaths({ repo: plan.repo, paths: plan.copyToWorktree });
  const secrets = hinted(() =>
    agentEnv({
      project: readEnvFile(join(plan.repo, PROJECT_ENV_FILE)),
      machine: readEnvFile(MACHINE_PATHS.envFile),
      host: process.env,
    }),
  );
  const runner = createSandcastleRunner(secrets);
  const paths = {
    skillsDir:
      config.machine.skillsDir === undefined
        ? null
        : expandHome({ path: config.machine.skillsDir, home: MACHINE_PATHS.home }),
    claudeHome: MACHINE_PATHS.claudeHome,
    logsDir: MACHINE_PATHS.logsDir,
    toolchain: versionManagerAccess({ env: process.env, home: MACHINE_PATHS.home }),
  };
  checkSkillsDir(paths.skillsDir);
  await prepareHost({
    home: MACHINE_PATHS.home,
    repo: plan.repo,
    claudeHome: paths.claudeHome,
    logsDir: paths.logsDir,
  });

  const tools = {
    gh: createExec({ bin: 'gh', cwd: plan.repo }),
    git: createHostGit(plan.repo),
  };
  const stamp = batchStamp(new Date());
  const jobs = await planJobs({
    issues: cli.issues,
    plan,
    stamp,
    paths,
    gh: tools.gh,
    branch: cli.branch,
  });
  if (jobs.length === 0) {
    console.log('No open agent-ready issues with every blocker closed.');
    return 0;
  }
  if (plan.sandbox === SANDBOX.seatbelt) {
    process.env.TMPDIR = SEATBELT_TMPDIR;
  }
  process.env.PATH = sandboxPath({ env: process.env, home: MACHINE_PATHS.home });
  const run = { batchId: stamp, pid: process.pid, now: new Date().toISOString() };
  const items = batchRecords({
    jobs,
    run: {
      ...run,
      base: await readBase(tools.git),
      merge: plan.merge,
      budgetMs: plan.budgetMs,
      lineage: lineageFromEnv(process.env),
    },
  });
  const controller = new AbortController();
  stopOnCtrlC({
    controller,
    records: { dir: MACHINE_PATHS.runsDir, ids: items.map(({ record }) => record.id) },
  });
  const signal =
    plan.budgetMs === null
      ? controller.signal
      : AbortSignal.any([controller.signal, AbortSignal.timeout(plan.budgetMs)]);

  const save = createSaveRecord({ dir: MACHINE_PATHS.runsDir, warn: console.warn });
  await pruneRunRecords({ dir: MACHINE_PATHS.runsDir }).catch(() => []);
  await Promise.all(items.map(({ record }) => save(record)));
  await queued();

  for (const { job, record } of items) {
    console.log(`start  ${job.branch}  id: ${record.id}  log: ${job.logPath}`);
  }
  const awake = {
    enabled: keepAwakeFor({ cli: cli.keepAwake, machine: config.machine.keepAwake }),
    platform: process.platform,
    pid: process.pid,
    log: console.log,
    warn: (message: string) => console.log(styleText('dim', message)),
  };
  const tracked = await keepingAwake(awake, () =>
    runJobs({
      items,
      limit: plan.parallel,
      signal,
      runner,
      save,
      control: { dir: MACHINE_PATHS.controlDir, since: run.now },
      slots: { dir: MACHINE_PATHS.slotsDir, max: config.machine.maxAgents ?? null },
    }),
  );
  const reports = await publishReports({
    reports: jobs.map((job, i) => ({ job, outcome: outcomeOf(tracked[i]) })),
    tools,
    secrets: Object.values(secrets),
    merge: plan.merge,
  });
  await Promise.all(
    tracked.map((finished, i) => {
      const pr = reports[i]?.pr;
      return finished instanceof Error || pr === undefined
        ? undefined
        : save(publishedRecord({ record: finished.record, pr }));
    }),
  );
  console.log(formatSummary(reports).join('\n'));
  if (reports.some(({ outcome }) => outcome instanceof Error && isSetupError(outcome.message))) {
    console.log(DOCTOR_HINT);
  }

  const failed = reports.filter(
    ({ outcome, pr }) => outcome instanceof Error || pr instanceof Error,
  ).length;
  notify(`${reports.length - failed} of ${reports.length} runs finished`);
  return failed > 0 ? 1 : 0;
};

// A run that sandwright retry or continue started holds their start lock until it has queued.
export const runCommand = (argv: string[]) =>
  holdStartLock(startLockFromEnv({ env: process.env, dir: MACHINE_PATHS.controlDir }), (queued) =>
    runBatch({ argv, queued }),
  );
