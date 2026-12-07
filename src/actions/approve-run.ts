import { isReviewNotPassed } from '#/run-state';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

const APPROVED_REASON = 'Approved anyway';

// You overrule the reviewer: the run's pull request opens as it is, and it leaves Needs attention.
export const approveRun = async (
  { runId }: { runId: string },
  deps: Pick<ActionDeps, 'readRecord' | 'writeRecord' | 'publishRun' | 'now'>,
): Promise<ActionResult> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  const { record } = loaded;
  if (!isReviewNotPassed(record)) {
    return { ok: false, reason: `${runId} didn't fail its review: there's nothing to approve.` };
  }
  if (record.issue === null) {
    return {
      ok: false,
      reason: `${runId} has no issue to open a pull request for. Merge its branch ${record.branch} yourself.`,
    };
  }
  const prUrl = await deps
    .publishRun(record)
    .catch((error: unknown) => (error instanceof Error ? error : new Error(String(error))));
  if (prUrl instanceof Error) {
    return { ok: false, reason: `Not published: ${prUrl.message}` };
  }
  await deps.writeRecord({
    ...record,
    prUrl,
    resolvedAt: deps.now().toISOString(),
    resolvedReason: APPROVED_REASON,
  });
  return { ok: true, message: `Approved ${runId} anyway: published ${prUrl}` };
};
