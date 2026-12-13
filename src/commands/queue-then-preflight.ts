import { failedRecord, type SaveRecord } from '#/run-state';
import { WAIT_REASON, type RunRecord } from '#/shared';
import type { PreflightFailed, PreflightResult } from './preflight.ts';

interface QueueDeps {
  readonly save: SaveRecord;
  // Releases the start lock: the runs are on the dashboard.
  readonly queued: () => Promise<void>;
  // Null when there is no preflight to wait for.
  readonly preflight: (() => Promise<PreflightResult>) | null;
  readonly end: () => void;
  readonly signal: AbortSignal;
  readonly now?: () => string;
}

const failureText = ({ result, record }: { result: PreflightFailed; record: RunRecord }) => {
  const branch = record.base === null ? '' : ` ${record.base.branch}`;
  return `\`${result.failure.command}\` fails on the base branch${branch}, so the run didn't start. Fix it on the base branch, or continue with --skip-preflight. Preflight log: ${result.logPath}`;
};

// The runs show on the dashboard first, waiting for the preflight, which takes minutes.
// Resolves to whether the runs may start. A failed preflight ends each run as failed.
export const queueThenPreflight = async ({
  items,
  deps,
}: {
  items: readonly { record: RunRecord }[];
  deps: QueueDeps;
}): Promise<boolean> => {
  const waitingFor = deps.preflight === null ? null : { reason: WAIT_REASON.preflight };
  await Promise.all(items.map(({ record }) => deps.save({ ...record, waitingFor })));
  await deps.queued();
  if (deps.preflight === null) {
    return true;
  }
  const result = await deps.preflight();
  if (result.passed) {
    await Promise.all(items.map(({ record }) => deps.save({ ...record, waitingFor: null })));
    return true;
  }
  if (!('aborted' in result) && !deps.signal.aborted) {
    await Promise.all(
      items.map(({ record }) =>
        deps.save(
          failedRecord({
            record,
            error: failureText({ result, record }),
            now: (deps.now ?? (() => new Date().toISOString()))(),
          }),
        ),
      ),
    );
  }
  deps.end();
  return false;
};
