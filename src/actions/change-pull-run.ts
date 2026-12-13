import { errorMessage } from '#/shared';
import { loadRun } from './load-run.ts';
import type { ActionDeps, ActionResult } from './types.ts';

const CHANGES = {
  ready: { resolvedReason: 'Marked its pull request ready', done: 'Marked %s ready for review' },
  close: { resolvedReason: 'Closed its pull request', done: 'Closed %s' },
} as const;

type Change = keyof typeof CHANGES;

const changeRun =
  (change: Change) =>
  async (
    { runId }: { runId: string },
    deps: Pick<ActionDeps, 'readRecord' | 'writeRecord' | 'changePull' | 'now'>,
  ): Promise<ActionResult> => {
    const loaded = await loadRun({ runId, readRecord: deps.readRecord });
    if (!loaded.ok) {
      return loaded;
    }
    const { record } = loaded;
    if (record.prUrl === null) {
      return { ok: false, reason: `${runId} has no pull request.` };
    }
    if (record.resolvedAt !== null) {
      return { ok: false, reason: `${runId} is already resolved.` };
    }
    const failed = await deps.changePull({ record, change }).then(
      () => null,
      (error: unknown) => errorMessage(error),
    );
    if (failed !== null) {
      return { ok: false, reason: `Couldn't ${change} ${record.prUrl}: ${failed}` };
    }
    await deps.writeRecord({
      ...record,
      resolvedAt: deps.now().toISOString(),
      resolvedReason: CHANGES[change].resolvedReason,
    });
    return { ok: true, message: CHANGES[change].done.replace('%s', record.prUrl) };
  };

// A green draft you looked at: out of draft, and the run is resolved.
export const readyRun = changeRun('ready');

// Closes the run's pull request, never its branch, and resolves the run.
export const closeRun = changeRun('close');
