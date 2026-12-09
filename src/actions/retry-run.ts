import { batchStamp, branchFor } from '#/job';
import { runId as runIdOf } from '#/run-state';
import { prefixOf, type RunRecord } from '#/shared';
import { LIVE_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import { runArgv } from './run-argv.ts';
import { startRun } from './start-run.ts';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

type RetryDeps = Pick<
  ActionDeps,
  'readRecord' | 'git' | 'logsDir' | 'spawnRun' | 'fileExists' | 'now' | 'lockStart' | 'unlockStart'
>;

// Branches are stamped by the minute: a run started now would land on this branch.
const nextBranchTaken = async ({ record, deps }: { record: RunRecord; deps: RetryDeps }) => {
  const branch = branchFor({
    prefix: prefixOf(record),
    name: record.name,
    stamp: batchStamp(deps.now()),
  });
  const exists = await deps
    .git(record.repo)(['rev-parse', '--verify', '-q', `refs/heads/${branch}`])
    .then(
      () => true,
      () => false,
    );
  const taken = exists || (await deps.readRecord(runIdOf(branch))) !== null;
  return { branch, taken };
};

const refusal = (record: RunRecord): string | null => {
  if (LIVE_STATUSES.includes(record.status)) {
    return `${record.id} is still ${record.status}. Stop it first: sandwright stop ${record.id}`;
  }
  if (record.prUrl !== null) {
    return `${record.id} already has a pull request: ${record.prUrl}. A retry would open another.${record.issue === null ? '' : ` To start over, close it, then: sandwright run --issues ${record.issue.number}`}`;
  }
  return null;
};

// The same task from scratch: a new sandwright run, so a new batch and a fresh branch.
export const retryRun = async (
  { runId }: { runId: string },
  deps: RetryDeps,
): Promise<ActionResult<StartedRun>> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  const refused = refusal(record);
  if (refused !== null) {
    return { ok: false, reason: refused };
  }
  if (record.branch.endsWith(`-${batchStamp(deps.now())}`)) {
    return {
      ok: false,
      reason: `${runId} started this minute, and a retry now would get its branch name. Try again in a minute.`,
    };
  }
  const next = await nextBranchTaken({ record, deps });
  if (next.taken) {
    return {
      ok: false,
      reason: `A retry now would get branch ${next.branch}, which already exists. Try again in a minute.`,
    };
  }
  const argv = runArgv({ record });
  const started = await startRun({
    record,
    argv,
    kind: 'retry',
    lockId: runIdOf(next.branch),
    deps,
  });
  if (!started.ok) {
    return started;
  }
  return {
    ...started,
    message: `Retrying ${runId} on a fresh branch: sandwright run started as pid ${started.pid}. Its output: ${started.logPath}`,
  };
};
