import { errorMessage } from '#/shared';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

// "It failed" on a run's follow-up: an agent-ready fix issue, with the person's note.
export const failRun = async (
  { runId, note }: { runId: string; note: string },
  deps: Pick<ActionDeps, 'readRecord' | 'openFix'>,
): Promise<ActionResult> => {
  const loaded = await loadRun({ runId, readRecord: deps.readRecord });
  if (!loaded.ok) {
    return loaded;
  }
  try {
    const url = await deps.openFix(loaded.record, note.trim());
    return { ok: true, message: `Opened ${url} to fix ${runId}` };
  } catch (error) {
    return {
      ok: false,
      reason: `Not opened: ${errorMessage(error)}`,
    };
  }
};
