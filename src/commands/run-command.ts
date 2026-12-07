import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { styleText } from 'node:util';
import { holdStartLock, startLockFromEnv } from '#/actions';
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
import { batchRunIdsSync, createSaveRecord, pruneRunRecords, queuedRecord } from '#/run-state';
import { SANDBOX } from '#/shared';
import { createSandcastleRunner } from '#/runners';
import { formatSummary } from '#/summary';
import { agentEnv } from './agent-env.ts';
import { DEFAULT_POLL_MS, MACHINE_PATHS, SEATBELT_TMPDIR } from './constants.ts';
import { planJobs } from './plan-jobs.ts';
import { runItems } from './run-items.ts';
import { stopOnCtrlC } from './stop-on-ctrl-c.ts';
import { watchRuns } from './watch-runs.ts';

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
  const jobs = cli.watch
    ? []
    : await planJobs({ issues: cli.issues, plan, stamp, paths, gh: tools.gh, branch: cli.branch });
  if (!cli.watch && jobs.length === 0) {
    console.log('No open agent-ready issues with every blocker closed.');
    return 0;
  }
  if (plan.sandbox === SANDBOX.seatbelt) {
    process.env.TMPDIR = SEATBELT_TMPDIR;
  }
  process.env.PATH = sandboxPath({ env: process.env, home: MACHINE_PATHS.home });
  const run = { batchId: stamp, pid: process.pid, now: new Date().toISOString() };
  const items = jobs.map((job) => ({ job, record: queuedRecord({ job, run }) }));
  const controller = new AbortController();
  stopOnCtrlC({
    controller,
    records: {
      dir: MACHINE_PATHS.runsDir,
      ids: cli.watch
        ? () => batchRunIdsSync({ dir: MACHINE_PATHS.runsDir, batchId: stamp })
        : () => items.map(({ record }) => record.id),
    },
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
  const context = {
    runner,
    signal,
    save,
    controlDir: MACHINE_PATHS.controlDir,
    landing: { tools, secrets: Object.values(secrets), merge: plan.merge },
    slots: { dir: MACHINE_PATHS.slotsDir, max: config.machine.maxAgents ?? null },
  };
  const pollMs = cli.pollMs ?? DEFAULT_POLL_MS;
  if (cli.watch) {
    console.log(
      `watch  batch: ${stamp}  checks every ${pollMs / 60_000}m for ready issues, until Ctrl-C or sandwright stop --batch ${stamp}`,
    );
  }
  const reports = await keepingAwake(awake, () =>
    cli.watch
      ? watchRuns({
          watch: {
            plan,
            paths,
            batchId: stamp,
            pollMs,
            dailyBudgetMs: cli.dailyBudgetMs,
            log: console.log,
            warn: console.warn,
          },
          context,
        })
      : runItems({ items, limit: plan.parallel, since: run.now, context }),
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
