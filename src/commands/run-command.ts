import { styleText } from 'node:util';
import { agentNamed } from '#/agents';
import { newBatch, trackBatch } from '#/batches';
import { catchingUp, findStalePulls } from '#/catch-up';
import { holdStartLock, lineageFromEnv, resumeFromEnv, startLockFromEnv } from '#/actions';
import { checkCopyPaths, findBriefs, loadConfig, resolveBudget, resolvePlan } from '#/config';
import { batchStamp } from '#/job';
import { createNotes } from '#/notes';
import { keepAwakeFor, keepingAwake } from '#/keep-awake';
import { parseRunArgs } from '#/plan';
import { queueSaver } from '#/queue';
import { batchRunIdsSync, createSaveRecord, pruneRunRecords, readRunRecord } from '#/run-state';
import { isHeadless } from '#/shared';
import { createSandcastleAsker, createSandcastleRunner, createSandcastleUpdater } from '#/runners';
import { agentPause, enterSandboxEnv, prepareAgents } from './agent-setup.ts';
import { batchRecords, readBase } from './batch-records.ts';
import { batchSummary } from './batch-summary.ts';
import { checkAdopted } from './check-adopted.ts';
import { carriedJobs } from './earlier-for.ts';
import { failedCount } from './failed-count.ts';
import { hostTools } from './host-tools.ts';
import { DEFAULT_POLL_MS, MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';
import { namedIssues } from './named-issues.ts';
import { planBatch } from './plan-batch.ts';
import { planJobs } from './plan-jobs.ts';
import { budgetClock, preflightBatch } from './preflight-batch.ts';
import { projectHealth } from './project-health.ts';
import { checkReplies } from './reply-runs.ts';
import { runItems } from './run-items.ts';
import { stopOnCtrlC } from './stop-on-ctrl-c.ts';
import { triagePass } from './triage-pass.ts';
import { watchRuns } from './watch-runs.ts';

// queued: called once this run's records are written, so a retry or continue may start again.
export const runBatch = async ({
  argv,
  queued,
}: {
  argv: string[];
  queued: () => Promise<void>;
}) => {
  const cli = parseRunArgs({ argv, cwd: process.cwd() });
  const config = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo: cli.repo });
  const briefs =
    cli.issues !== null || cli.pulls !== null || cli.briefs.length > 0
      ? cli.briefs
      : await findBriefs(cli.repo);
  const plan = resolvePlan({ cli: { ...cli, briefs }, ...config });
  const budget = resolveBudget({ cli, ...config });
  await checkCopyPaths({ repo: plan.repo, paths: plan.copyToWorktree });
  const { secrets, paths } = await prepareAgents({ plan, machine: config.machine });
  const tools = hostTools(plan.repo);
  const runner = checkAdopted({ runner: createSandcastleRunner(secrets), git: tools.git });
  const stamp = batchStamp(new Date());
  enterSandboxEnv(plan);
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort(new Error('Stopped with Ctrl-C')));
  if (cli.triage) {
    await triagePass({
      setup: { plan, paths, asker: createSandcastleAsker(secrets), signal: controller.signal },
      tools: { ...tools, log: console.log },
      options: { trustedAuthors: config.project.triage.trustedAuthors, dryRun: false, stamp },
    });
  }
  const named = await namedIssues({ gh: tools.gh, cli });
  named.skipped.forEach((line) => console.log(line));
  const { jobs, stale } = await planBatch({
    cli: { ...cli, issues: named.numbers },
    deps: {
      planJobs: (input) => planJobs({ ...input, plan, stamp, paths, ...tools }),
      findStale: () => findStalePulls(tools),
      checkReplies: checkReplies(tools.gh),
      warn: console.warn,
    },
  });
  if (!cli.watch && jobs.length === 0) {
    console.log('No open agent-ready issues with every blocker closed.');
    return 0;
  }
  const { signal, runs } = budgetClock({ signal: controller.signal, budgetMs: plan.budgetMs });
  const checked = { jobs, stamp, skip: cli.skipPreflight };
  if (!(await preflightBatch({ batch: checked, run: { secrets, git: tools.git, signal } }))) {
    return 1;
  }
  const lineage = lineageFromEnv(process.env);
  const carried = await carriedJobs({
    jobs,
    lineage,
    read: (id) => readRunRecord({ dir: MACHINE_PATHS.runsDir, id }),
  });
  const run = { batchId: stamp, pid: process.pid, now: new Date().toISOString() };
  const items = batchRecords({
    jobs: carried,
    run: {
      ...run,
      base: await readBase(tools.git),
      merge: plan.merge,
      budget,
      watch: false,
      lineage,
      resume: resumeFromEnv(process.env),
    },
  });
  stopOnCtrlC({
    controller,
    records: {
      dir: MACHINE_PATHS.runsDir,
      ids: cli.watch
        ? () => batchRunIdsSync({ dir: MACHINE_PATHS.runsDir, batchId: stamp })
        : () => items.map(({ record }) => record.id),
    },
  });
  const batch = trackBatch({
    dir: MACHINE_PATHS.batchesDir,
    batch: newBatch({
      id: stamp,
      pid: process.pid,
      cwd: process.cwd(),
      argv,
      options: {
        parallel: plan.parallel,
        merge: plan.merge,
        budgetMs: plan.budgetMs,
        watch: cli.watch,
      },
      runIds: items.map(({ record }) => record.id),
      resume: resumeFromEnv(process.env),
      now: run.now,
    }),
    warn: console.warn,
  });
  process.prependOnceListener('SIGINT', batch.stop);
  const save = batch.save(createSaveRecord({ dir: MACHINE_PATHS.runsDir, warn: console.warn }));
  await pruneRunRecords({ dir: MACHINE_PATHS.runsDir }).catch(() => []);
  await Promise.all(items.map(({ record }) => save(record)));
  await queued();

  for (const { job, record } of items) {
    console.log(`start  ${job.branch}  id: ${record.id}  log: ${job.logPath}`);
  }
  const awake = {
    enabled: keepAwakeFor({ cli: cli.keepAwake, machine: config.machine.keepAwake }),
    platform: process.platform,
    headless: isHeadless({ platform: process.platform, env: process.env }),
    pid: process.pid,
    log: console.log,
    warn: (message: string) => console.log(styleText('dim', message)),
  };
  const context = {
    runner: catchingUp({ runner, stale }),
    updater: createSandcastleUpdater(secrets),
    ...runs,
    save,
    controlDir: MACHINE_PATHS.controlDir,
    landing: { tools, secrets: Object.values(secrets), merge: plan.merge },
    slots: { dir: MACHINE_PATHS.slotsDir, max: config.machine.maxAgents ?? null },
    landed: batch.landed,
    notes: createNotes({
      mode: config.project.notes,
      tools,
      secrets: Object.values(secrets),
      warn: console.warn,
    }),
    pause: agentPause({ agent: agentNamed(plan.agent), secrets }),
  };
  const pollMs = cli.pollMs ?? DEFAULT_POLL_MS;
  if (cli.watch) {
    console.log(
      `watch  batch: ${stamp}  checks every ${pollMs / 60_000}m for ready issues, until Ctrl-C or sandwright stop --batch ${stamp}`,
    );
  }
  const reports = await keepingAwake(awake, () =>
    (cli.watch
      ? watchRuns({
          watch: {
            plan,
            paths,
            batchId: stamp,
            pollMs,
            dailyBudgetMs: cli.dailyBudgetMs,
            budget,
            log: console.log,
            warn: console.warn,
            onNextCheck: batch.nextCheck,
            onQueue: queueSaver({ dir: MACHINE_PATHS.queuesDir, repo: plan.repo }),
            onCheck: checkReplies(tools.gh),
            paused: projectHealth({ repo: plan.repo, gh: tools.gh }),
          },
          context,
        })
      : runItems({ items, limit: plan.parallel, since: run.now, context })
    ).finally(batch.end),
  );
  console.log(batchSummary({ reports, budget, skipped: named.skipped }));

  const failed = failedCount(reports);
  notify(`${reports.length - failed} of ${reports.length} runs finished`);
  return failed > 0 ? 1 : 0;
};

// A run that sandwright retry or continue started holds their start lock until it has queued.
export const runCommand = (argv: string[]) =>
  holdStartLock(startLockFromEnv({ env: process.env, dir: MACHINE_PATHS.controlDir }), (queued) =>
    runBatch({ argv, queued }),
  );
