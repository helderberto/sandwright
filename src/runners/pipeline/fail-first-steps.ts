import type { Job, RunContext } from '#/shared';
import type { SandboxSession } from '#/runners';
import { abortable } from './abortable.ts';
import type { CheckFailure } from './checks-prompt.ts';
import { failsOnBase } from './fails-on-base.ts';
import { flakyTests } from './flaky-check.ts';
import { testsOnBase } from './tests-on-base.ts';

// The steps that look at the failure outside the branch: the fail-first gate's two, both skipped
// when the job has none, and the run of a failed check on the base commit.
export const failFirstSteps = ({
  job,
  session,
  base,
  context: { signal, baseCheck },
  log,
}: {
  job: Job;
  session: Pick<SandboxSession, 'exec'>;
  base: string;
  context: Pick<RunContext, 'signal' | 'baseCheck'>;
  log: (text: string) => Promise<void>;
}) => ({
  failsOnBase: failsOnBase({
    exec: (command) => abortable({ signal, work: session.exec(command) }),
    log,
    base,
    known: baseCheck,
  }),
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
