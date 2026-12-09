import { redact, type MainCheck, type RunMainCheck } from '#/shared';

// What a record keeps of the check: the failing command, the revert or why not, secrets masked.
export const recordedMainCheck = ({ passed, failed, revert, held }: MainCheck): RunMainCheck => ({
  passed,
  failed: failed === undefined ? null : redact(failed.command),
  revert:
    revert === undefined
      ? null
      : redact(revert instanceof Error ? `not merged: ${revert.message}` : revert),
  held: held ?? null,
});
