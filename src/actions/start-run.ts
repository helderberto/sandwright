import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

// Seconds too, so two starts in one minute don't share a log.
const logStamp = (date: Date) =>
  date.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');

type Started = { readonly ok: true } & StartedRun;

// Starts a new sandwright run process for a record's task, detached so it outlives the caller.
export const startRun = async ({
  record,
  argv,
  kind,
  lockId = record.id,
  deps,
}: {
  record: RunRecord;
  argv: readonly string[];
  kind: 'retry' | 'continue';
  // The id the new run's record gets: two starts of it at once would race for one branch.
  lockId?: string;
  deps: Pick<
    ActionDeps,
    'logsDir' | 'spawnRun' | 'fileExists' | 'now' | 'lockStart' | 'unlockStart'
  >;
}): Promise<Started | Extract<ActionResult, { ok: false }>> => {
  if (!deps.fileExists(record.repo)) {
    return { ok: false, reason: `The repo ${record.repo} is gone.` };
  }
  if (record.issue === null && !deps.fileExists(record.brief)) {
    return {
      ok: false,
      reason: `The brief ${record.brief} is gone, so its task can't run again.`,
    };
  }
  const startLock = await deps.lockStart(lockId);
  if (startLock === null) {
    return {
      ok: false,
      reason: `${lockId} is already starting. Look for it in sandwright runs in a moment.`,
    };
  }
  const logPath = join(deps.logsDir, `${kind}-${logStamp(deps.now())}-${record.id}.log`);
  try {
    const pid = await deps.spawnRun({
      repo: record.repo,
      argv,
      logPath,
      startLock,
      lineage: { kind, runId: record.id },
    });
    return { ok: true, pid, logPath };
  } catch (error) {
    await deps.unlockStart(startLock);
    throw error;
  }
};
