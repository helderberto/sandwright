import { SANDBOX, type Job } from '#/shared';
import type { Sandbox } from './sandbox-types.ts';

// Each job names its sandbox: sandwright's own, or the other one the runner has.
export const chosenSandbox = ({ own, other }: { own: Sandbox; other: Sandbox }): Sandbox => {
  const pick = (job: Job) => (job.sandbox === SANDBOX.sandwright ? own : other);
  return {
    create: (spec) => pick(spec.job).create(spec),
    ask: (request) => pick(request.job).ask(request),
  };
};
