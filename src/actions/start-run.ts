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
  deps,
}: {
  record: RunRecord;
  argv: readonly string[];
  kind: 'retry' | 'continue';
  deps: Pick<ActionDeps, 'logsDir' | 'spawnRun' | 'fileExists' | 'now'>;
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
  const logPath = join(deps.logsDir, `${kind}-${logStamp(deps.now())}-${record.id}.log`);
  const pid = await deps.spawnRun({ repo: record.repo, argv, logPath });
  return { ok: true, pid, logPath };
};
