import { agentNamed } from '#/agents';
import { catchingUp, findStalePulls } from '#/catch-up';
import { holdStartLock, lineageFromEnv, resumeFromEnv, startLockFromEnv } from '#/actions';
import { checkCopyPaths, findBriefs, loadConfig } from '#/config';
import { claimBatchId } from '#/batches';
import { createNotes } from '#/notes';
import { keepingAwake } from '#/keep-awake';
import { parseRunArgs } from '#/plan';
import { queueSaver } from '#/queue';
import { batchRunIdsSync, createSaveRecord, pruneRunRecords, readRunRecord } from '#/run-state';
import { createJobAsker, createJobUpdater } from '#/runners';
import { awakeSetup } from './awake-setup.ts';
import { agentPause, enterSandboxEnv, prepareAgents } from './agent-setup.ts';
import { batchRecords, readBase } from './batch-records.ts';
import { batchSummary } from './batch-summary.ts';
import { carriedJobs } from './earlier-for.ts';
import { failedCount } from './failed-count.ts';
import { hostTools, landingFor, mainGreenContext } from './host-tools.ts';
import { makeRunner } from './make-runner.ts';
import { DEFAULT_POLL_MS, MACHINE_PATHS } from './constants.ts';
import { notify } from './notify.ts';
import { namedIssues } from './named-issues.ts';
import { planRun } from './plan-run.ts';
import { planBatch } from './plan-batch.ts';
import { planJobs } from './plan-jobs.ts';
import { budgetClock, preflightBatch } from './preflight-batch.ts';
import { projectHealth } from './project-health.ts';
import { checkIssues } from './check-follow-ups.ts';
import { runItems } from './run-items.ts';
import { checkRunBranch } from './check-run-branch.ts';
import { trackRunBatch } from './track-run-batch.ts';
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
  const { plan, budget } = planRun({ cli: { ...cli, briefs }, config, log: console.log });
  await checkCopyPaths({ repo: plan.repo, paths: plan.copyToWorktree });
  const { secrets, paths } = await prepareAgents({ plan, machine: config.machine });
  const tools = hostTools(plan.repo);
  const { labels, settings } = plan;
  await checkRunBranch({
    branch: cli.branch,
    current: settings.branchPrefix,
    records: tools.records,
  });
  const runner = makeRunner({ secrets, machine: config.machine, tools, plan });
  const stamp = await claimBatchId({ dir: MACHINE_PATHS.batchesDir, date: new Date() });
  enterSandboxEnv();
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort(new Error('Stopped with Ctrl-C')));
  if (cli.triage) {
    await triagePass({
      setup: { plan, paths, asker: createJobAsker(secrets), signal: controller.signal },
      tools: { ...tools, log: console.log },
      options: {
        trustedAuthors: config.project.triage.trustedAuthors,
        labels,
        dryRun: false,
        stamp,
      },
    });
  }
  const named = await namedIssues({ gh: tools.gh, cli });
  named.skipped.forEach((line) => console.log(line));
  const { jobs, stale } = await planBatch({
    cli: { ...cli, issues: named.numbers },
    deps: {
      planJobs: (input) => planJobs({ ...input, plan, stamp, paths, ...tools }),
      findStale: () =>
        findStalePulls({ ...tools, current: settings.branchPrefix, records: tools.records }),
      checkReplies: checkIssues({ gh: tools.gh, labels }),
      warn: console.warn,
    },
  });
  if (!cli.watch && jobs.length === 0) {
    console.log('No open ready issues with every blocker closed.');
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
  const batch = trackRunBatch({
    dir: MACHINE_PATHS.batchesDir,
    batch: {
      id: stamp,
      argv,
      plan,
      watch: cli.watch,
      runIds: items.map(({ record }) => record.id),
      resume: resumeFromEnv(process.env),
      now: run.now,
    },
  });
  process.prependOnceListener('SIGINT', batch.stop);
  const save = batch.save(createSaveRecord({ dir: MACHINE_PATHS.runsDir, warn: console.warn }));
  await pruneRunRecords({ dir: MACHINE_PATHS.runsDir }).catch(() => []);
  await Promise.all(items.map(({ record }) => save(record)));
  await queued();

  for (const { job, record } of items) {
    console.log(`start  ${job.branch}  id: ${record.id}  log: ${job.logPath}`);
  }
  const awake = awakeSetup({ cli: cli.keepAwake, machine: config.machine.keepAwake });
  const context = {
    runner: catchingUp({ runner, stale }),
    updater: createJobUpdater(secrets),
    ...runs,
    save,
    controlDir: MACHINE_PATHS.controlDir,
    landing: landingFor({ tools, secrets, plan, project: config.project }),
    ...mainGreenContext({ plan, tools, secrets, config, signal: controller.signal }),
    slots: { dir: MACHINE_PATHS.slotsDir, max: config.machine.maxAgents ?? null },
    landed: batch.landed,
    notes: createNotes({
      mode: config.project.notes,
      labels,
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
            onCheck: checkIssues({ gh: tools.gh, labels }),
            paused: projectHealth({ repo: plan.repo, gh: tools.gh, labels }),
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
