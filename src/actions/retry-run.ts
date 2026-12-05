import { batchStamp } from '#/job';
import { LIVE_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import { runArgv } from './run-argv.ts';
import { startRun } from './start-run.ts';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

// The same task from scratch: a new sandwright run, so a new batch and a fresh branch.
export const retryRun = async (
  { runId }: { runId: string },
  deps: Pick<ActionDeps, 'readRecord' | 'logsDir' | 'spawnRun' | 'fileExists' | 'now'>,
): Promise<ActionResult<StartedRun>> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (LIVE_STATUSES.includes(record.status)) {
    return {
      ok: false,
      reason: `${runId} is still ${record.status}. Stop it first: sandwright stop ${runId}`,
    };
  }
  if (record.prUrl !== null) {
    return {
      ok: false,
      reason: `${runId} already has a pull request: ${record.prUrl}. A retry would open another.${record.issue === null ? '' : ` To start over, close it, then: sandwright run --issues ${record.issue.number}`}`,
    };
  }
  // Branches are stamped by the minute: a new run now would land on this run's branch.
  if (record.branch.endsWith(`-${batchStamp(deps.now())}`)) {
    return {
      ok: false,
      reason: `${runId} started this minute, and a retry now would get its branch name. Try again in a minute.`,
    };
  }
  const started = await startRun({ record, argv: runArgv({ record }), kind: 'retry', deps });
  if (!started.ok) {
    return started;
  }
  return {
    ...started,
    message: `Retrying ${runId} on a fresh branch: sandwright run started as pid ${started.pid}. Its output: ${started.logPath}`,
  };
};
