import type { Runner } from '#/shared';
import type { StalePull } from './types.ts';

// A catch-up run that ends short says what kept it behind, for Needs attention.
export const catchingUp =
  ({ runner, stale }: { runner: Runner; stale: readonly StalePull[] }): Runner =>
  async (job, context) => {
    const found = stale.find(({ pull }) => pull === job.pull?.number);
    if (found === undefined) {
      return runner(job, context);
    }
    const failure = new Error(`Couldn't catch up with ${found.base}: ${found.reason}`);
    const outcome = await runner(job, context).catch((error: unknown) => {
      throw context.signal.aborted ? error : failure;
    });
    if (!outcome.completed) {
      throw failure;
    }
    return outcome;
  };
