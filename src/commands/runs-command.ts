import {
  expandRunId,
  formatRun,
  overlapRows,
  formatRuns,
  parseRunsArgs,
  runsJson,
} from '#/actions';
import { loadProjectConfig } from '#/config';
import { createExec } from '#/exec';
import { closedIssuesIn } from '#/issues';
import { readQueues, writeQueue } from '#/queue';
import { stuckChains } from '#/run-view';
import { isProcessAlive, readRunRecords } from '#/run-state';
import { overlapText, overlapsOf, type RunRecord } from '#/shared';
import { MACHINE_PATHS } from './constants.ts';
import { runsNext } from './runs-next.ts';

export const nextIssues = async ({ json, repo }: { json: boolean; repo: string }) =>
  runsNext({
    tools: {
      gh: createExec({ bin: 'gh', cwd: repo }),
      writeQueue: (queue) => writeQueue({ dir: MACHINE_PATHS.queuesDir, queue }),
      records: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
    },
    options: {
      repo,
      labels: (await loadProjectConfig(repo)).labels,
      json,
      now: new Date(),
    },
  });

const closedIssuesOf = (records: readonly RunRecord[]) =>
  closedIssuesIn({
    repos: [...new Set(records.map(({ repo }) => repo))],
    gh: (repo) => createExec({ bin: 'gh', cwd: repo }),
  });

const showRun = async ({
  runId,
  records,
  json,
}: {
  runId: string;
  records: readonly RunRecord[];
  json: boolean;
}) => {
  const found = await expandRunId(runId, { readRecords: async () => records });
  const record = found.ok ? records.find(({ id }) => id === found.runId) : undefined;
  if (!found.ok || record === undefined) {
    console.error(found.ok ? `No run ${runId}` : found.reason);
    return 1;
  }
  if (json) {
    const closedIssues = await closedIssuesOf([record]);
    const run = runsJson({ records, isAlive: isProcessAlive, closedIssues }).find(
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
  const { json, next, runId } = parseRunsArgs(argv);
  if (next) {
    console.log(await nextIssues({ json, repo: process.cwd() }));
    return 0;
  }
  const records = await readRunRecords({ dir: MACHINE_PATHS.runsDir });
  if (runId !== null) {
    return showRun({ runId, records, json });
  }
  const closedIssues = await closedIssuesOf(records);
  if (json) {
    console.log(
      JSON.stringify(runsJson({ records, isAlive: isProcessAlive, closedIssues }), null, 2),
    );
    return 0;
  }
  console.log(formatRuns({ records, now: new Date(), closedIssues }).join('\n'));
  return 0;
};
