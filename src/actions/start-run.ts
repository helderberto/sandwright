import { join } from 'node:path';
import type { RunRecord } from '#/shared';
import type { ActionDeps, ActionResult, StartedRun } from './types.ts';

// Seconds too, so two starts in one minute don't share a log.
const logStamp = (date: Date) =>
  date.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-');

type Started = { readonly ok: true; readonly message: string } & StartedRun;

const labelOf = (record: RunRecord) =>
  record.issue === null ? record.name : `#${record.issue.number}`;

const VERB = { retry: 'Retrying', continue: 'Continuing' } as const;
const NOUN = { retry: 'Retry', continue: 'Continue' } as const;

// Starts a new sandwright run process for a record's task, detached so it outlives the caller.
// It answers once that run has queued its record, or failed to.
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
    | 'logsDir'
    | 'spawnRun'
    | 'fileExists'
    | 'now'
    | 'lockStart'
    | 'unlockStart'
    | 'recordStartPid'
    | 'awaitStart'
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
  const label = labelOf(record);
  const startLock = await deps.lockStart(lockId);
  if (startLock === null) {
    return {
      ok: false,
      reason: `${label} is already starting — it shows under Running once it's queued.`,
    };
  }
  const logPath = join(deps.logsDir, `${kind}-${logStamp(deps.now())}-${record.id}.log`);
  const pid = await deps
    .spawnRun({
      repo: record.repo,
      argv,
      logPath,
      startLock,
      lineage: { kind, runId: record.id },
    })
    .catch(async (error: unknown) => {
      await deps.unlockStart(startLock);
      throw error;
    });
  await deps.recordStartPid({ path: startLock, pid });
  const outcome = await deps.awaitStart({ lock: startLock, pid, logPath });
  if (outcome.kind === 'failed') {
    return {
      ok: false,
      reason: `${NOUN[kind]} didn't start: ${outcome.reason} Its log: ${logPath}`,
    };
  }
  const message =
    outcome.kind === 'queued'
      ? `${VERB[kind]} ${label} — run queued.`
      : `${VERB[kind]} ${label} — still preparing. Its log: ${logPath}`;
  return { ok: true, pid, logPath, message };
};
