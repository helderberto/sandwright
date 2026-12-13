import { RUN_ID_PATTERN } from '#/run-state';
import { RUN_STATUS, type RunRecord } from '#/shared';
import { resolvedRecord, resolveRefusal } from './resolve-run.ts';
import type { ActionDeps, ActionResult, ResolveSelection } from './types.ts';

const finishedBefore = ({ record, before }: { record: RunRecord; before: Date }) =>
  Date.parse(record.finishedAt ?? record.queuedAt) < before.getTime();

const matches = ({ record, selection }: { record: RunRecord; selection: ResolveSelection }) =>
  'batchId' in selection
    ? record.batchId === selection.batchId
    : record.status === RUN_STATUS.failed &&
      finishedBefore({ record, before: selection.failedBefore });

const nothingMatched = (selection: ResolveSelection) =>
  'batchId' in selection
    ? `No run in batch ${selection.batchId} needs attention. Nothing to resolve.`
    : `No unresolved run failed before ${selection.failedBefore.toISOString()}. Nothing to resolve.`;

// Resolves every run of a batch that needs attention, or every failed run older than a time.
export const resolveRuns = async (
  { selection, reason }: { selection: ResolveSelection; reason: string | null },
  deps: Pick<ActionDeps, 'readRecords' | 'writeRecord' | 'endComment' | 'now'>,
): Promise<ActionResult> => {
  if ('batchId' in selection && !RUN_ID_PATTERN.test(selection.batchId)) {
    return {
      ok: false,
      reason: `Invalid batch id "${selection.batchId}": use the id sandwright runs lists`,
    };
  }
  const picked = (await deps.readRecords()).filter(
    (record) => matches({ record, selection }) && resolveRefusal(record) === null,
  );
  if (picked.length === 0) {
    return { ok: false, reason: nothingMatched(selection) };
  }
  const now = deps.now();
  await Promise.all(
    picked.map(async (record) => {
      const resolved = resolvedRecord({ record, reason, now });
      await deps.writeRecord(resolved);
      await deps.endComment({ record: resolved });
    }),
  );
  const ids = picked.map(({ id }) => id).join(', ');
  return {
    ok: true,
    message: `Resolved ${picked.length === 1 ? '1 run' : `${picked.length} runs`}: ${ids}.`,
  };
};
