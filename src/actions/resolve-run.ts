import { isHeld, type RunRecord } from '#/shared';
import { ATTENTION_STATUSES } from './constants.ts';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

// Why a run can't be resolved, or null when it can.
export const resolveRefusal = (record: RunRecord): string | null => {
  if (record.resolvedAt !== null) {
    return `${record.id} is already resolved. Undo it with sandwright unresolve ${record.id}`;
  }
  if (!ATTENTION_STATUSES.includes(record.status) && !isHeld(record)) {
    return `${record.id} is ${record.status}: only a failed, incomplete, blocked, stopped or interrupted run can be resolved.`;
  }
  return null;
};

export const resolvedRecord = ({
  record,
  reason,
  now,
}: {
  record: RunRecord;
  reason: string | null;
  now: Date;
}): RunRecord => ({ ...record, resolvedAt: now.toISOString(), resolvedReason: reason });

// Marks a run handled: it leaves Needs attention, and keeps its branch, log and record.
export const resolveRun = async (
  { runId, reason }: { runId: string; reason: string | null },
  deps: Pick<ActionDeps, 'readRecord' | 'writeRecord' | 'endComment' | 'now'>,
): Promise<ActionResult> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  const refusal = resolveRefusal(record);
  if (refusal !== null) {
    return { ok: false, reason: refusal };
  }
  const resolved = resolvedRecord({ record, reason, now: deps.now() });
  await deps.writeRecord(resolved);
  await deps.endComment({ record: resolved });
  return {
    ok: true,
    message: `Resolved ${runId}: it no longer needs attention, and keeps its branch ${record.branch}.`,
  };
};

export const unresolveRun = async (
  { runId }: { runId: string },
  deps: Pick<ActionDeps, 'readRecord' | 'writeRecord'>,
): Promise<ActionResult> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (record.resolvedAt === null) {
    return { ok: false, reason: `${runId} isn't resolved. Nothing to undo.` };
  }
  await deps.writeRecord({ ...record, resolvedAt: null, resolvedReason: null });
  return { ok: true, message: `${runId} needs attention again.` };
};
