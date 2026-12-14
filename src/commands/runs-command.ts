import {
  expandRunId,
  formatRun,
  overlapRows,
  formatRuns,
  parseRunsArgs,
  runsJson,
} from '#/actions';
import { loadConfig, resolveSettings } from '#/config';
import { createExec } from '#/exec';
import { readQueues, writeQueue } from '#/queue';
import { stuckChains } from '#/run-view';
import { formatScoreboard, scoreboard } from '#/scoreboard';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { overlapText, overlapsOf, type LinkStates, type RunRecord } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { runsLinkStates } from './link-states.ts';
import { runsNext } from './runs-next.ts';

export const nextIssues = async ({ json, repo }: { json: boolean; repo: string }) => {
  const { machine, project } = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo });
  return runsNext({
    tools: {
      gh: createExec({ bin: 'gh', cwd: repo }),
      writeQueue: (queue) => writeQueue({ dir: MACHINE_PATHS.queuesDir, queue }),
      records: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
    },
    options: {
      repo,
      labels: project.labels,
      json,
      now: new Date(),
      chores: project.schedules ?? [],
      branchPrefix: resolveSettings({ machine: machine.settings, project: project.settings })
        .branchPrefix,
    },
  });
};

const showRun = async ({
  runId,
  records,
  states,
  json,
}: {
  runId: string;
  records: readonly RunRecord[];
  states: LinkStates;
  json: boolean;
}) => {
  const found = await expandRunId(runId, { readRecords: async () => records });
  const record = found.ok ? records.find(({ id }) => id === found.runId) : undefined;
  if (!found.ok || record === undefined) {
    console.error(found.ok ? `No run ${runId}` : found.reason);
    return 1;
  }
  if (json) {
    const run = runsJson({ records, isAlive: isProcessAlive, states }).find(
      ({ id }) => id === record.id,
    );
    console.log(JSON.stringify(run, null, 2));
    return 0;
  }
  const queues = await readQueues(MACHINE_PATHS.queuesDir);
  const stops = stuckChains({
    blocked: queues.filter(({ repo }) => repo === record.repo).flatMap(({ blocked }) => blocked),
    records: records.filter(({ repo }) => repo === record.repo),
  })
    .filter(({ blocker }) => blocker === record.issue?.number)
    .map(({ text }) => text);
  const overlaps = overlapsOf(records)
    .filter(({ runId }) => runId === record.id)
    .map(overlapText);
  console.log([...formatRun(record, stops), ...overlapRows(overlaps)].join('\n'));
  return 0;
};

export const runsCommand = async (argv: string[]) => {
  const { json, next, stats, window, runId } = parseRunsArgs(argv);
  if (next) {
    console.log(await nextIssues({ json, repo: process.cwd() }));
    return 0;
  }
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  if (stats) {
    const rows = scoreboard({ runs: records, window, now: Date.now() });
    console.log(
      json ? JSON.stringify(rows, null, 2) : formatScoreboard({ rows, window }).join('\n'),
    );
    return 0;
  }
  const states = await runsLinkStates(async () => records)();
  if (runId !== null) {
    return showRun({ runId, records, states, json });
  }
  if (json) {
    console.log(JSON.stringify(runsJson({ records, isAlive: isProcessAlive, states }), null, 2));
    return 0;
  }
  console.log(formatRuns({ records, now: new Date(), states }).join('\n'));
  return 0;
};
