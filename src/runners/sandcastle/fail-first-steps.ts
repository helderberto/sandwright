import type { Job } from '#/shared';
import type { SandboxSession } from '#/runners';
import { abortable } from './abortable.ts';
import type { CheckFailure } from './checks-prompt.ts';
import { flakyTests } from './flaky-check.ts';
import { testsOnBase } from './tests-on-base.ts';

// The two steps of a run's fail-first gate, both skipped when the job has none.
export const failFirstSteps = ({
  job,
  session,
  base,
  signal,
  log,
}: {
  job: Job;
  session: Pick<SandboxSession, 'exec'>;
  base: string;
  signal: AbortSignal;
  log: (text: string) => Promise<void>;
}) => ({
  flaky: (failure: CheckFailure) =>
    job.failFirst === null
      ? Promise.resolve(null)
      : abortable({
          signal,
          work: flakyTests({
            exec: (command) => session.exec(command),
            log,
            run: { base, failFirst: job.failFirst },
            failure,
          }),
        }),
  failFirst: () =>
    job.failFirst === null
      ? Promise.resolve([])
      : abortable({
          signal,
          work: testsOnBase({
            exec: (command) => session.exec(command),
            log,
            run: { base, failFirst: job.failFirst },
          }),
        }),
});
