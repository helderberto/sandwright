import { restartStuck } from '#/restart';
import type { Earlier } from '#/shared';
import type { RunReport } from '#/summary';
import type { PickedPull } from '#/watch';
import { reportReason, succeeded } from './report-reason.ts';
import type { RunContext } from './run-items.ts';

// The last catch-up attempt failed: restart the issue, unless the pull request is a person's.
// A restart that breaks only warns, and the pull request stays in Needs attention.
export const restartAfterCatchUp = async ({
  pick,
  context,
  run,
  warn,
}: {
  pick: PickedPull;
  context: RunContext;
  run: (input: { issue: number; earlier: Earlier }) => Promise<RunReport>;
  warn: (message: string) => void;
}) => {
  if (!pick.retry) {
    return;
  }
  const { gh, records = async () => [] } = context.landing.tools;
  const runFresh = async (input: { issue: number; earlier: Earlier }) => {
    const report = await run(input);
    return { ok: succeeded(report), reason: reportReason(report) };
  };
  try {
    await restartStuck({
      stale: pick.stale,
      deps: { gh, labels: context.landing.labels, records, runFresh },
    });
  } catch (error) {
    warn(
      `Couldn't restart PR #${pick.stale.pull}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
