import type { RunResume } from '#/shared';
import { STEP_TIMEOUT_MS } from './constants.ts';
import type { ResumeDeps, ResumePlan } from './types.ts';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

const TIMED_OUT = {
  ok: false as const,
  reason: `still going after ${STEP_TIMEOUT_MS / 1000}s. Resume goes on without it.`,
};

// A step that never settles must not keep resume, and the service after it, waiting.
const bounded = <T>(work: Promise<T>) =>
  new Promise<T | typeof TIMED_OUT>((done, fail) => {
    const timer = setTimeout(() => done(TIMED_OUT), STEP_TIMEOUT_MS);
    work.then(done, fail).finally(() => clearTimeout(timer));
  });

// One step: its line says what it did or why it didn't. Returns 1 when it failed.
const step = async ({
  label,
  log,
  work,
}: {
  label: string;
  log: ResumeDeps['log'];
  work: () => Promise<{ ok: true; message: string } | { ok: false; reason: string }>;
}) => {
  const result = await bounded(
    work().catch((error: unknown) => ({ ok: false as const, reason: message(error) })),
  );
  log(`${label}: ${result.ok ? result.message : result.reason}`);
  return result.ok ? 0 : 1;
};

const next = ({ resume, gapMs }: { resume: RunResume | null; gapMs: number }) => ({
  count: (resume?.count ?? 0) + 1,
  gapMs,
});

const sequence = (works: readonly (() => Promise<number>)[]) =>
  works.reduce<Promise<number>>(
    async (sum, work) => (await sum) + (await work()),
    Promise.resolve(0),
  );

const resumeBatch = async ({ plan, deps }: { plan: ResumePlan; deps: ResumeDeps }) => {
  const { batch, gapMs } = plan;
  const { log } = deps;
  log(`batch ${batch.id}`);
  // Marked first: if this resume dies halfway, nothing it did is ever done twice.
  deps.markResumed(batch.id);
  return sequence([
    ...plan.continue.map(
      (record) => () =>
        step({
          label: `  continue  ${record.id}`,
          log,
          work: () => deps.continueRun({ record, resume: next({ resume: record.resume, gapMs }) }),
        }),
    ),
    ...plan.start.map(
      (record) => () =>
        step({
          label: `  start     ${record.id}`,
          log,
          work: () => deps.startRun({ record, resume: next({ resume: record.resume, gapMs }) }),
        }),
    ),
    ...plan.publish.map(
      (record) => () =>
        step({
          label: `  publish   ${record.id}`,
          log,
          work: async () => ({
            ok: true,
            message: await deps.publish({ record, merge: batch.options.merge }),
          }),
        }),
    ),
    ...(plan.watch
      ? [
          () =>
            step({
              label: '  watch',
              log,
              work: () => deps.startWatch({ batch, resume: next({ resume: batch.resume, gapMs }) }),
            }),
        ]
      : []),
  ]);
};

// Each batch under its lock, checked fresh: two resumes at once never both act on one batch.
// Returns how many steps failed.
export const applyResume = (plans: readonly ResumePlan[], deps: ResumeDeps) =>
  sequence(
    plans.map((plan) => async () => {
      const lock = await deps.lockBatch(plan.batch.id);
      if (lock === null) {
        deps.log(`batch ${plan.batch.id}: another sandwright resume has it`);
        return 0;
      }
      try {
        const fresh = await deps.readBatch(plan.batch.id);
        return fresh === null || fresh.resumedAt !== null ? 0 : await resumeBatch({ plan, deps });
      } finally {
        await deps.unlockBatch(lock);
      }
    }),
  );
